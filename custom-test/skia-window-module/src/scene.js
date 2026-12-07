import * as canvas from "jayess:canvas";

export function scene()
{
  return canvas.renderScene('<scene width="640" height="360" background="#141f32" layout="none"><rectangle x="60" y="75" width="520" height="210" fill="#35c9ac"/><ellipse id="indicator" x="240" y="100" width="160" height="160" fill="#ffd777"/><ellipse width="100" height="100" fill="#FF0000"></ellipse></scene>');
}
