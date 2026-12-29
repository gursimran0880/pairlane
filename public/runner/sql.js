/*
 * Runs untrusted SQL against a new in-memory SQLite database for every test.
 * The frame puts sql.js in front of this file and passes the compiled engine.
 */
{
  const post = self.postMessage.bind(self);
  const now = performance.now.bind(performance);
  const MAX_ROWS = 200;
  let SQL;

  const same = (a, b) =>
    typeof a === "number" && typeof b === "number" ? Math.abs(a - b) < 1e-9 : a === b;

  /** The rows of the last statement that returns any. */
  const query = (db, sql) => {
    let table = null;
    for (const statement of db.iterateStatements(sql)) {
      const columns = statement.getColumnNames();
      const rows = [];
      let count = 0;
      while (statement.step()) if (++count <= MAX_ROWS) rows.push(statement.get().map((v) => (v instanceof Uint8Array ? "[blob]" : v)));
      if (columns.length) table = { columns, rows, count };
    }
    return table;
  };

  const run = ({ code, tests, setup }) => {
    tests.forEach((test, index) => {
      post({ type: "start", index });
      const db = new SQL.Database();
      const began = now();
      try {
        db.exec(setup ?? "");
        db.exec(test.args[0] ?? "");
        const table = query(db, code);
        const ms = now() - began;
        if (!table) {
          post({ type: "result", index, pass: false, error: "The query returned no result. Write a SELECT.", ms });
        } else {
          const want = test.expected;
          const pass = table.count === want.length && table.rows.every((row, i) =>
            row.length === want[i].length && row.every((v, j) => same(v, want[i][j])));
          post({ type: "result", index, pass, table, ms });
        }
      } catch (error) {
        post({ type: "result", index, pass: false, error: String(error?.message ?? error), ms: now() - began });
      }
      db.close();
    });
    post({ type: "done" });
  };

  self.onmessage = async ({ data }) => {
    if (data.type === "run") return run(data.job);
    try {
      const { module } = data.files;
      SQL = await initSqlJs({
        instantiateWasm(imports, done) {
          WebAssembly.instantiate(module, imports).then((instance) => done(instance, module));
          return {};
        },
      });
      post({ type: "ready" });
    } catch (error) {
      post({ type: "fatal", text: `SQL could not start. ${error}` });
    }
  };
}
