// Hero background: layers of backend code in 3D.
// The code decodes itself on load, the cursor is a lens that brings up the syntax colours,
// lines light up as if a debugger were stepping through them, and a click "recompiles" outwards.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const hero = document.querySelector('#home');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FONT = '"JetBrains Mono", ui-monospace, Consolas, monospace';

const LINE = 24, EXEC = 3;

const SNIPPETS = [
`// routes/matches.ts
router.get('/matches/:id', auth, async (req, res) => {
  const key = \`match:\${req.params.id}\`;
  const cached = await redis.get(key);
  if (cached) return res.json(JSON.parse(cached));

  const match = await Match.findByPk(req.params.id, {
    include: [Team, Competition],
  });
  if (!match) return res.status(404).json({ error: 'Not found' });

  await redis.set(key, JSON.stringify(match), 'EX', 60);
  return res.json(match);
});`,
`// middleware/auth.ts
export async function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.sendStatus(401);
  try {
    const user = jwt.verify(token, process.env.JWT_SECRET);
    const session = await sessions.find(user.sid);
    if (!session || session.revoked) return res.sendStatus(401);
    req.user = user;
    next();
  } catch {
    res.sendStatus(401);
  }
}`,
`-- reports/standings.sql
SELECT t.id, t.name,
       COUNT(m.id)    AS played,
       SUM(r.points)  AS points
FROM   teams t
JOIN   results r ON r.team_id = t.id
JOIN   matches m ON m.id = r.match_id
WHERE  m.competition_id = 12
GROUP  BY t.id
ORDER  BY points DESC
LIMIT  20;`,
`// PlayerController.php
public function index(Request $request)
{
    return Cache::remember('players', 300, function () {
        return Player::with('team')
            ->where('active', true)
            ->orderBy('name')
            ->paginate(25);
    });
}`,
`// jobs/notify.ts
const lock = await redlock.acquire(['push:kickoff'], 5000);
try {
  for (const device of await Device.findAll()) {
    await queue.add('push', { token: device.token });
  }
} finally {
  await lock.release();
}`,
`$ git commit -m "cache match feed in redis"
$ npm run build
> tsc -p tsconfig.json
$ pm2 reload api --update-env
[api] online  GET /health 200 3ms`
];

const KEYWORDS = /^(const|async|await|return|if|for|of|try|catch|finally|export|function|public|new|true|false|SELECT|FROM|JOIN|ON|WHERE|GROUP|BY|ORDER|LIMIT|AS|DESC|COUNT|SUM)$/;

// one repeating tile of code; syntax colours are baked in and the shader decides how much of them to show
function codeTile(width, height, size, shift) {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const g = canvas.getContext('2d');
    g.scale(scale, scale);
    g.font = `500 ${size}px ${FONT}`;
    g.textBaseline = 'top';
    const line = LINE, columns = 3, columnWidth = width / columns;
    const rows = [];
    for (let c = 0; c < columns; c++) {
        const lines = [0, 1, 2, 3].flatMap(i => SNIPPETS[(c * 2 + i + shift) % SNIPPETS.length].split('\n').concat(''));
        g.save();
        g.beginPath();
        g.rect(c * columnWidth, 0, columnWidth - 24, height);
        g.clip();
        rows.push([]);
        lines.slice(0, Math.floor(height / line)).forEach((text, row) => {
            if (text.trim() && !/^\s*(\/\/|--)/.test(text)) { rows[c].push(row); }
            let x = c * columnWidth + 12;
            const comment = /^\s*(\/\/|--)/.test(text);
            (comment ? [text] : text.match(/'[^']*'|`[^`]*`|"[^"]*"|\$?\w+|\s+|./g) || []).forEach(token => {
                g.fillStyle = comment ? '#5f6b8a'
                    : /^['"`]/.test(token) ? '#9ee6a8'
                    : KEYWORDS.test(token) ? '#b39dff'
                    : /^\d+$/.test(token) ? '#f5b971'
                    : /^\$?\w+$/.test(token) ? (/^[A-Z]/.test(token) ? '#5ee0ee' : '#dbe2f5')
                    : '#7f8bb0';
                g.fillText(token, x, row * line + 5);
                x += g.measureText(token).width;
            });
        });
        g.restore();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    texture.userData = { rows };
    return texture;
}

async function start() {
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
    catch (e) { return; }
    try { await document.fonts.load('500 14px "JetBrains Mono"'); } catch (e) { /* fall back to a system mono font */ }

    const canvas = renderer.domElement;
    canvas.className = 'hero-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    hero.insertBefore(canvas, hero.firstChild);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 10, 8000);
    const shared = {
        uMouse: { value: new THREE.Vector2() },
        uRadius: { value: 240 },
        uDpr: { value: 1 },
        uTime: { value: 0 },
        uIntro: { value: reduce ? 99 : 0 },
        uClick: { value: new THREE.Vector3(0, 0, 99) }   // x, y, seconds since the click
    };

    // back layer first, then the front one
    const layers = [
        { depth: -520, tile: [1500, 912], size: 14, shift: 3, faint: 0.05, lit: 0.3, speed: 6 },
        { depth: 0, tile: [1500, 912], size: 14, shift: 0, faint: 0.11, lit: 0.95, speed: 11 }
    ].map(layer => {
        const material = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: {
                ...shared,
                uMap: { value: codeTile(layer.tile[0], layer.tile[1], layer.size, layer.shift) },
                uRepeat: { value: new THREE.Vector2(1, 1) },
                uScroll: { value: 0 },
                uFaint: { value: layer.faint },
                uLit: { value: layer.lit },
                uTile: { value: new THREE.Vector2(layer.tile[0], layer.tile[1]) },
                uExec: { value: Array.from({ length: EXEC }, () => new THREE.Vector3(-1, 0, 0)) }  // column, row, strength
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }`,
            fragmentShader: `
                uniform sampler2D uMap;
                uniform vec2 uRepeat, uMouse, uTile;
                uniform float uScroll, uFaint, uLit, uRadius, uDpr, uTime, uIntro;
                uniform vec3 uClick;
                uniform vec3 uExec[${EXEC}];
                varying vec2 vUv;
                float hash(vec2 v) { return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
                void main() {
                    vec2 uv = (vUv - 0.5) * uRepeat + vec2(0.5, 0.5 - uScroll);
                    vec2 away = gl_FragCoord.xy - uMouse;
                    float reach = length(away);
                    float torch = 1.0 - smoothstep(0.0, uRadius, reach);

                    // lens: pull the sample towards the cursor to magnify what is under it
                    vec2 lensUv = uv - away / uDpr / uTile * torch * torch * 0.24;

                    // decode on load, and again in a ring around a click
                    vec2 cell = floor(fract(lensUv) * uTile / vec2(8.4, ${LINE}.0));
                    float seed = hash(cell);
                    float waiting = step(uIntro, seed * 0.7 + (1.0 - vUv.y) * 1.1);
                    float ring = (reach / uDpr) - uClick.z * 850.0;
                    float recompiling = step(uClick.z, 1.6) * step(-170.0, ring) * step(ring, 0.0) * step(0.35, seed);
                    float scrambled = max(waiting, recompiling);
                    float tick = floor(uTime * 14.0);
                    vec2 jump = vec2(floor(hash(cell + tick) * 40.0) * 8.4, floor(hash(cell - tick) * 30.0) * ${LINE}.0) / uTile;
                    vec4 code = texture2D(uMap, lensUv + jump * scrambled);

                    vec3 color = mix(vec3(0.55, 0.6, 0.8), code.rgb, torch);
                    color = mix(color, vec3(0.3, 0.85, 0.95), scrambled * 0.8);
                    float alpha = code.a * mix(uFaint, uLit, torch);
                    alpha = mix(alpha, code.a * (uFaint + 0.22), scrambled);

                    // bars: the line under the cursor, and the lines the debugger is stepping through
                    float row = floor(fract(1.0 - lensUv.y) * uTile.y / ${LINE}.0);
                    float mouseRow = floor(fract(1.0 - uv.y - away.y / uDpr / uTile.y) * uTile.y / ${LINE}.0);
                    float bar = (row == mouseRow ? 0.09 * torch : 0.0) * step(0.001, uLit - 0.5);
                    vec3 barColor = vec3(0.49, 0.36, 1.0);
                    float x = fract(lensUv.x) * uTile.x;
                    for (int i = 0; i < ${EXEC}; i++) {
                        float inside = x - uExec[i].x * uTile.x / 3.0;
                        if (uExec[i].x < 0.0 || row != uExec[i].y || inside < 0.0 || inside > 420.0) continue;
                        float marker = step(inside, 3.0);
                        bar = max(bar, uExec[i].z * (marker * 0.8 + 0.13 * (1.0 - inside / 420.0)));
                        barColor = vec3(0.2, 0.83, 0.6);
                        alpha = mix(alpha, code.a * 0.85, uExec[i].z * (1.0 - inside / 420.0));
                        color = mix(color, code.rgb, uExec[i].z);
                    }
                    float total = alpha + bar * (1.0 - alpha);
                    gl_FragColor = vec4((color * alpha + barColor * bar * (1.0 - alpha)) / max(total, 0.001), total);
                }`
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
        mesh.position.z = layer.depth;
        scene.add(mesh);
        return { mesh, material, ...layer };
    });

    const mouse = new THREE.Vector2(0.4, 0);      // -1..1
    const torch = mouse.clone();
    const tilt = new THREE.Vector2();
    let lastMove = -10, time = 0, previous = performance.now(), visible = true, distance = 1000;

    hero.addEventListener('pointermove', e => {
        const r = canvas.getBoundingClientRect();
        mouse.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        lastMove = time;
    });
    hero.addEventListener('pointerdown', e => {
        if (reduce || e.target.closest('a, button')) { return; }
        const r = canvas.getBoundingClientRect(), ratio = renderer.getPixelRatio();
        shared.uClick.value.set((e.clientX - r.left) * ratio, (r.bottom - e.clientY) * ratio, 0);
    });

    // each "thread" steps down a few lines of one column, then jumps somewhere else
    const front = layers[layers.length - 1];
    const rows = front.material.uniforms.uMap.value.userData.rows;
    const threads = Array.from({ length: EXEC }, (_, i) => ({ column: i, at: 0, left: 0, wait: 1.8 + i * 0.7 }));
    const step = dt => threads.forEach((t, i) => {
        const bar = front.material.uniforms.uExec.value[i];
        t.wait -= dt;
        if (t.wait <= 0) {
            if (t.left <= 0) {
                t.column = Math.floor(Math.random() * 3);
                t.at = Math.floor(Math.random() * rows[t.column].length);
                t.left = 5 + Math.floor(Math.random() * 5);
            } else {
                t.at = (t.at + 1) % rows[t.column].length;
                t.left--;
            }
            t.wait = 0.45 + Math.random() * 0.2;
            bar.set(t.column, rows[t.column][t.at], t.left ? 1 : 0);
        }
    });

    function frame(now) {
        const dt = Math.min((now - previous) / 1000, 0.05);
        previous = now;
        time += dt;
        shared.uTime.value = time;
        shared.uClick.value.z += dt;
        // wait for the intro loader to lift before decoding
        const loader = document.getElementById('loader');
        if (!loader || loader.classList.contains('done')) { shared.uIntro.value += dt; }
        if (!reduce && shared.uIntro.value > 1.8) { step(dt); }

        // drift on its own until the visitor moves the mouse
        const idle = time - lastMove > 3;
        const aim = idle ? new THREE.Vector2(0.45 + Math.sin(time * 0.35) * 0.35, Math.sin(time * 0.55) * 0.4) : mouse;
        torch.lerp(reduce ? mouse : aim, reduce ? 1 : 0.12);
        tilt.lerp(idle || reduce ? new THREE.Vector2() : mouse, 0.05);

        layers.forEach(layer => {
            layer.mesh.rotation.set(-tilt.y * 0.07, tilt.x * 0.11, 0);
            layer.material.uniforms.uScroll.value = reduce ? 0 : (time * layer.speed / layer.tile[1]) % 1;
        });
        camera.position.set(tilt.x * 60, tilt.y * 35, distance);
        camera.lookAt(0, 0, 0);
        shared.uMouse.value.set((torch.x + 1) / 2 * canvas.width, (torch.y + 1) / 2 * canvas.height);
        renderer.render(scene, camera);
    }

    const resize = () => {
        const w = hero.clientWidth, h = hero.clientHeight;
        renderer.setSize(w, h, false);
        shared.uDpr.value = renderer.getPixelRatio();
        camera.aspect = w / h;
        // at depth 0 one world unit is one CSS pixel, so the code stays crisp
        distance = h / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        camera.updateProjectionMatrix();
        shared.uRadius.value = Math.min(300, Math.max(170, w * 0.2)) * renderer.getPixelRatio();
        layers.forEach(layer => {
            const cover = (distance - layer.depth) / distance * 1.35;
            layer.mesh.scale.set(w * cover, h * cover, 1);
            layer.material.uniforms.uRepeat.value.set(w * cover / layer.tile[0], h * cover / layer.tile[1]);
        });
        if (reduce) { frame(performance.now()); }
    };

    const loop = now => {
        if (visible && !document.hidden) { frame(now); } else { previous = now; }
        requestAnimationFrame(loop);
    };

    window.addEventListener('resize', resize);
    resize();
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }).observe(hero);
    }
    if (!reduce) { requestAnimationFrame(loop); }
    canvas.classList.add('ready');
}

if (hero) { start(); }
