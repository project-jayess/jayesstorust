import * as http from "jayess:http";
import { waitSync } from "jayess:async";
import { get } from "jayess:object";
import { setTimeout } from "jayess:timers";

function handle(request, reply) {
  const score = http.getSignedCookie(request, "score", "probe-secret");
  if (score === null) {
    http.setStatus(reply, 401);
    http.end(reply, "invalid");
    return;
  }
  http.setSignedCookie(reply, "score", score, "probe-secret", { path: "/", httpOnly: true, sameSite: "lax" });
  http.end(reply, score);
}

function dispatch(server) {
  waitSync(http.dispatch(server));
}

export function checkRoundTrip() {
  const server = http.createServer(handle);
  const url = `http://127.0.0.1:${http.localPort(server)}/`;
  const signed = http.signSession("42", "probe-secret");
  try {
    setTimeout(dispatch, 0, [server]);
    const ok = waitSync(http.request({
      url, headers: { Cookie: `score=invalid; score=${signed}` }, timeoutMillis: 4000,
    }));
    if (ok.statusCode !== 200 || http.text(ok) !== "42" ||
        get(ok.headers, "set-cookie") !== `score=${signed}; Path=/; HttpOnly; SameSite=Lax`) { return false; }

    setTimeout(dispatch, 0, [server]);
    const bad = waitSync(http.request({ url, headers: { Cookie: "score=42.bad" }, timeoutMillis: 4000 }));
    return bad.statusCode === 401 && http.text(bad) === "invalid" && get(bad.headers, "set-cookie") === null;
  } finally {
    http.close(server);
  }
}
