// Node 25+ removed buffer.SlowBuffer, which jsonwebtoken's dependency
// (buffer-equal-constant-time) still reads when it loads. Keep this as the
// first import in server.js.
import buffer from "node:buffer";

if (!buffer.SlowBuffer) {
  buffer.SlowBuffer = buffer.Buffer;
}
