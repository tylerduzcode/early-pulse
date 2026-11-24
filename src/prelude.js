const $ = id => document.getElementById(id);
// Read a number field. Values outside the field's min/max (typos like SpO₂ "9" or HR "-5") count as blank,
// and the field is marked invalid so the person can see it was ignored.
const num = id => {
  const e = $(id), v = parseFloat(e.value);
  const lo = e.min === "" || e.min == null ? -Infinity : +e.min, hi = e.max === "" || e.max == null ? Infinity : +e.max;
  const bad = e.value !== "" && !(v >= lo && v <= hi);
  if (e.setAttribute) bad ? e.setAttribute("aria-invalid", "true") : e.removeAttribute("aria-invalid");
  return bad ? NaN : v;
};
const on = id => $(id).checked;
let MODEL = null;   // heart model, trained when the heart check is first opened
