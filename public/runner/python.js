/*
 * Runs untrusted Python in a module worker with no network. The frame hands
 * over the interpreter's files, so nothing is downloaded from here. Loaded
 * before any untrusted code, and thrown away after one run.
 */
const post = self.postMessage.bind(self);
const now = performance.now.bind(performance);

const HARNESS = `
import ast, json, sys, traceback

def _plain(v):
    if isinstance(v, (list, tuple)): return [_plain(x) for x in v]
    if isinstance(v, dict): return {str(k): _plain(x) for k, x in v.items()}
    return v

def _same(a, b):
    if isinstance(a, bool) or isinstance(b, bool): return a is b
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(map(_same, a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(_same(a[k], b[k]) for k in a)
    return type(a) in (int, float) and type(b) in (int, float) and a == b or type(a) is type(b) and a == b

def _show(v):
    try: return json.dumps(_plain(v), ensure_ascii=False, default=repr)[:2000]
    except Exception: return repr(v)[:2000]

def _trace(error):
    # Only the lines the person wrote, not this file.
    frames = [f for f in traceback.extract_tb(error.__traceback__) if f.filename == "solution.py"]
    where = "".join(f"\\n  line {f.lineno}, in {f.name}" for f in frames[-5:])
    if isinstance(error, SyntaxError) and error.filename == "solution.py": where = f"\\n  line {error.lineno}"
    return ("".join(traceback.format_exception_only(type(error), error)).strip().split("\\n")[-1] + where)[:2000]

def _run(code, name, driver, tests, start, result, fatal, now):
    scope = {"__name__": "solution"}
    try:
        exec(compile(code, "solution.py", "exec"), scope)
    except BaseException as error:
        return fatal(_trace(error))
    target = scope.get(name)
    if not callable(target):
        return fatal(f"Define {name}.")
    if driver:
        helpers = {}
        exec(compile(driver, "driver.py", "exec"), helpers)
        solution, drive = target, helpers["drive"]
        target = lambda *args: drive(solution, *args)
    for index, test in enumerate(json.loads(tests)):
        start(index)
        began = now()
        try:
            actual = target(*test["args"])
            took = now() - began
            result(index, _same(_plain(actual), test["expected"]), _show(actual), None, took)
        except BaseException as error:
            result(index, False, None, _trace(error), now() - began)
_run
`;

const print = (level) => (text) => post({ type: "log", level, text });
let python;

self.onmessage = async ({ data }) => {
  if (data.type === "init") {
    try {
      const { module, stdlib, loader, engine } = data.files;
      // The loader asks for two files. Give it the ones already in memory.
      self.fetch = async (url) => {
        if (String(url).endsWith(".zip")) return new Response(stdlib);
        return new Response(null, { headers: { "content-type": "application/wasm" } });
      };
      const real = WebAssembly.instantiateStreaming;
      WebAssembly.instantiateStreaming = async (_, imports) => ({ module, instance: await WebAssembly.instantiate(module, imports) });
      const [{ loadPyodide }, { default: createPyodideModule }] = await Promise.all([import(loader), import(engine)]);
      python = await loadPyodide({
        indexURL: "memory:/", packageBaseUrl: "memory:/", createPyodideModule,
        lockFileContents: data.files.lock, stdin: () => null, stdout: print("log"), stderr: print("error"),
      });
      WebAssembly.instantiateStreaming = real;
      post({ type: "ready" });
    } catch (error) {
      post({ type: "fatal", text: `Python could not start. ${error}` });
    }
    return;
  }
  const { code, functionName, tests, driver } = data.job;
  try {
    const run = python.runPython(HARNESS, { globals: python.toPy({}) });
    run(
      code, functionName, driver ?? "", JSON.stringify(tests),
      (index) => post({ type: "start", index }),
      (index, pass, actual, error, ms) => post({ type: "result", index, pass, actual: actual ?? undefined, error: error ?? undefined, ms }),
      (text) => post({ type: "fatal", text }),
      now,
    );
    post({ type: "done" });
  } catch (error) {
    post({ type: "fatal", text: String(error).slice(0, 2000) });
  }
};
