/* Optional diagnostic capture for the real scene draw calls. This is not a
   browser or a DOM/layout test. Replay with scripts/neva-review.py (Cairo). */
const contexts = new Set();
let recording = true;
function recorder() {
  let matrix = [1, 0, 0, 1, 0, 0];
  const stack = [];
  let props = { globalAlpha: 1, fillStyle: "#000000", strokeStyle: "#000000", lineWidth: 1 };
  const state = { log: [], frozen: false, reset() {
    this.log = [["setTransform", ...matrix], ...Object.entries(props).map(([k, v]) => ["property", k, v])];
  } };
  const multiply = ([a, b, c, d, e, f]) => {
    const [u, v, w, x, y, z] = matrix;
    matrix = [u*a+w*b, v*a+x*b, u*c+w*d, v*c+x*d, u*e+w*f+y, v*e+x*f+z];
  };
  const proxy = new Proxy(state, {
    get(target, key) {
      if (key in target) return target[key];
      if (key in props) return props[key];
      return (...args) => {
        if (recording) target.log.push([key, ...args]);
        if (key === "save") stack.push([matrix.slice(), { ...props }]);
        if (key === "restore" && stack.length) [matrix, props] = stack.pop();
        if (key === "translate") multiply([1, 0, 0, 1, ...args]);
        if (key === "scale") multiply([args[0], 0, 0, args[1], 0, 0]);
        if (key === "rotate") {
          const c = Math.cos(args[0]), s = Math.sin(args[0]);
          multiply([c, s, -s, c, 0, 0]);
        }
      };
    },
    set(target, key, value) { props[key] = value; if (recording) target.log.push(["property", key, value]); return true; },
  });
  contexts.add(state);
  return proxy;
}
function reset(enabled) {
  recording = enabled;
  if (recording) for (const context of contexts) if (!context.frozen) context.reset();
}
function freeze() {
  for (const context of contexts) context.frozen = true;
}
function serialize(canvas) {
  return { width: canvas.width || 720, height: canvas.height || 360,
    commands: canvas.getContext("2d").log.map(([op, ...args]) => [op, ...args.map((arg) => {
      if (arg?.captureFile) return { src: arg.captureFile };
      if (arg?.getContext) return serialize(arg);
      return arg;
    })]) };
}
module.exports = { recorder, reset, freeze, serialize };
