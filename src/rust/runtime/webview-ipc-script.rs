pub(crate) const INITIALIZE: &str = r#"
(origin, token, limit, capacity, customFrame) => {
    if (window.top !== window || location.protocol + "//" + location.host !== origin) return;

    const documentId = Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
    const pending = new Map();
    const encoder = new TextEncoder();
    let next = 0;

    function request(job, payload = "") {
        return new Promise((resolve, reject) => {
            if (typeof job !== "string" || job.length === 0 || typeof payload !== "string") {
                reject(new TypeError("Jayess requests require a job name and a string payload"));
                return;
            }
            if (pending.size >= capacity || next === 0xffffffff) {
                reject(new Error("Jayess request capacity reached"));
                return;
            }
            const id = ++next;
            const wire = JSON.stringify([token, documentId, id, job, payload]);
            if (encoder.encode(wire).byteLength > limit) {
                reject(new Error("Jayess request is too large"));
                return;
            }
            pending.set(id, { resolve, reject });
            try {
                window.ipc.postMessage(wire);
            } catch (error) {
                pending.delete(id);
                reject(error);
            }
        });
    }

    function receive(document, id, ok, text) {
        if (document !== documentId) return;
        const request = pending.get(id);
        if (request === undefined) return;
        pending.delete(id);
        if (ok) request.resolve(text);
        else request.reject(new Error(text));
    }

    const api = { request };
    if (customFrame) {
        const control = (name) => window.ipc.postMessage(JSON.stringify([token, documentId, 0, name, ""]));
        api.controls = Object.freeze({
            drag: () => control("drag"),
            minimize: () => control("minimize"),
            toggleMaximize: () => control("toggleMaximize"),
            close: () => control("close"),
        });
    }
    Object.defineProperties(window, {
        jayess: { value: Object.freeze(api) },
        __jayessWebGuiReply: { value: receive },
    });
}
"#;
