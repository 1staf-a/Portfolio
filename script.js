'use strict';

// Inextensible planar cantilever under a vertical end force.
// Dimensionless arc length u runs from clamp (0) to tip (1).
// theta'' = -load*cos(theta), theta(0) = 0, theta'(1) = 0.
// Shoot backwards from a horizontal-to-vertical tip angle using velocity Verlet.
function elastica(load) {
  const N = 160, h = 1 / N;
  function shoot(angle, record) {
    let slope = 0;
    for (let i = N; i > 0; --i) {
      if (record) record[i] = angle;
      slope += 0.5 * h * load * Math.cos(angle);
      angle -= h * slope;
      slope += 0.5 * h * load * Math.cos(angle);
    }
    return angle;
  }
  let lo = 0, hi = Math.PI / 2;
  for (let i = 0; i < 36; ++i) {
    const mid = (lo + hi) / 2;
    if (shoot(mid) < 0) lo = mid;
    else hi = mid;
  }
  const angles = [0], tip = load ? (lo + hi) / 2 : 0;
  shoot(tip, angles);
  let x = 0, y = 0;
  const path = ['M64 348'];
  for (let i = 1; i <= N; ++i) {
    const a = (angles[i-1] + angles[i]) / 2;
    x += h * Math.cos(a);
    y += h * Math.sin(a);
    if (!(i % 4)) path.push('L' + (64 + 356*x).toFixed(2) + ' ' + (348 - 356*y).toFixed(2));
  }
  return {d:path.join(' '), x:64+356*x, y:348-356*y, deflection:y, tip};
}

const loadInput = document.querySelector('#force');
if (loadInput) {
  const draw = () => {
    const force = Number(loadInput.value);
    const curve = elastica(force);
    document.querySelector('#curve').setAttribute('d',curve.d);
    document.querySelector('#tip').setAttribute('transform','translate('+curve.x+' '+curve.y+')');
    document.querySelector('#force-arrow').style.opacity = force ? 1 : 0;
    document.querySelector('#value').textContent = force.toFixed(1);
    document.querySelector('#deflection').textContent = curve.deflection.toFixed(3);
    document.querySelector('#angle').textContent = (curve.tip * 180 / Math.PI).toFixed(1) + '°';
  };
  loadInput.addEventListener('input',draw);
  draw();
}

const filters = document.querySelectorAll('[data-filter]');
filters.forEach(button => button.addEventListener('click', () => {
  const category = button.dataset.filter;
  filters.forEach(b => b.setAttribute('aria-pressed',String(b === button)));
  let count = 0;
  for (const row of document.querySelectorAll('[data-field]')) {
    row.hidden = category !== 'All' && row.dataset.field !== category;
    if (!row.hidden) count++;
  }
  document.querySelector('#count').textContent = count + (count === 1 ? ' project' : ' projects');
}));
document.querySelectorAll('[data-enhance]').forEach(el => el.hidden = false);
document.querySelector('[data-print]')?.addEventListener('click', () => window.print());
