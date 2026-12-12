// Stand-in for supabase-js used by the test harness. Every query is sent to
// window.__mockdb (exposed by the Node test runner), so the "cloud" survives
// reloads and is shared between browser contexts (= two devices).
(function () {
  function Q(table) {
    this.t = table; this.op = 'select'; this.f = []; this.o = null; this.lim = null; this.rng = null;
    this.one = null; this.cols = '*'; this.opts = {}; this.payload = null; this.conf = null;
  }
  var P = Q.prototype;
  P.select = function (cols, opts) { if (this.op === 'select') this.op = 'select'; this.cols = cols || '*'; this.opts = opts || {}; this.retSel = true; return this; };
  P.insert = function (rows) { this.op = 'insert'; this.payload = rows; return this; };
  P.upsert = function (rows, o) { this.op = 'upsert'; this.payload = rows; this.conf = (o && o.onConflict) || 'id'; return this; };
  P.update = function (obj) { this.op = 'update'; this.payload = obj; return this; };
  P.delete = function () { this.op = 'delete'; return this; };
  ['eq', 'neq', 'gte', 'lte', 'gt', 'lt', 'like', 'ilike', 'is', 'contains'].forEach(function (k) {
    P[k] = function (c, v) { this.f.push([k, c, v]); return this; };
  });
  P.in = function (c, v) { this.f.push(['in', c, v]); return this; };
  P.not = function (c, op, v) { this.f.push(['not', c, [op, v]]); return this; };
  P.or = function (expr) { this.f.push(['or', null, expr]); return this; };
  P.match = function (obj) { var s = this; Object.keys(obj).forEach(function (k) { s.f.push(['eq', k, obj[k]]); }); return this; };
  P.filter = function (c, op, v) { this.f.push([op, c, v]); return this; };
  P.order = function (c, o) { this.o = [c, !(o && o.ascending === false)]; return this; };
  P.limit = function (n) { this.lim = n; return this; };
  P.range = function (a, b) { this.rng = [a, b]; return this; };
  P.single = function () { this.one = 'single'; return this; };
  P.maybeSingle = function () { this.one = 'maybe'; return this; };
  P.abortSignal = function () { return this; };
  P.then = function (res, rej) {
    var req = { t: this.t, op: this.op, f: this.f, o: this.o, lim: this.lim, rng: this.rng, one: this.one, cols: this.cols, opts: this.opts, payload: this.payload, conf: this.conf };
    return window.__mockdb(JSON.stringify(req)).then(function (s) { return JSON.parse(s); }).then(res, rej);
  };
  var session = { user: { id: 'u1', email: 'coach@test.dev' }, access_token: 'x' };
  window.supabase = {
    createClient: function () {
      return {
        from: function (t) { return new Q(t); },
        rpc: function (name, args) { return window.__mockdb(JSON.stringify({ rpc: name, args: args || {} })).then(function (x) { return JSON.parse(x); }); },
        auth: {
          getSession: function () { return Promise.resolve({ data: { session: session }, error: null }); },
          getUser: function () { return Promise.resolve({ data: { user: session.user }, error: null }); },
          onAuthStateChange: function () { return { data: { subscription: { unsubscribe: function () {} } } }; },
          signInWithPassword: function () { return Promise.resolve({ data: { session: session }, error: null }); },
          signOut: function () { return Promise.resolve({ error: null }); },
          updateUser: function () { return Promise.resolve({ error: null }); },
          resetPasswordForEmail: function () { return Promise.resolve({ error: null }); }
        },
        channel: function () { var c = { on: function () { return c; }, subscribe: function () { return c; }, unsubscribe: function () {} }; return c; },
        removeChannel: function () {}
      };
    }
  };
})();
