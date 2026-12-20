import { expressFiles } from "../stdlib/express-request.js";
import { stringDictionary } from "../stdlib/string-dictionary.js";
import { rustType } from "./value-types.js";

export const expressUploadView = `
fn express_upload_view(uploads: Option<&JayessHttpUploads>) -> (${rustType(stringDictionary)}, ${rustType(expressFiles)}) {
    let Some(uploads) = uploads else { return (Default::default(), Default::default()); };
    let fields = uploads.fields.iter().map(|(name, value)| (name.as_str().into(), value.as_str().into())).collect();
    let files = uploads.files.iter().map(|file| std::rc::Rc::new(std::cell::RefCell::new((file.field.as_str().into(),
        file.filename.as_str().into(), file.content_type.as_str().into(), file.path.to_string_lossy().as_ref().into(), file.size as f64)))).collect();
    (std::rc::Rc::new(std::cell::RefCell::new(fields)), std::rc::Rc::new(files))
}
`;
