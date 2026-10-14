// 3D-просмотр модели из игры (скин или машина) в досье: медленное вращение, поворот мышью или пальцем.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

export function createViewer(container, { rim = '#d9412b' } = {}) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.className = 'viewer__canvas';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff4e8, 0x15151a, 1.2));
    const key = new THREE.DirectionalLight(0xfff1e0, 2.6); key.position.set(-2, 3, 4); scene.add(key);
    const fill = new THREE.DirectionalLight(0xb8c8ff, 0.6); fill.position.set(3, 1, 2); scene.add(fill);
    const rimA = new THREE.DirectionalLight(new THREE.Color(rim), 3); rimA.position.set(2.5, 2.5, -3); scene.add(rimA);
    const rimB = new THREE.DirectionalLight(new THREE.Color(rim), 1.8); rimB.position.set(-2.5, 2, -3); scene.add(rimB);
    const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 100);
    const pivot = new THREE.Group();
    scene.add(pivot);

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let model = null, raf = 0, alive = true, angle = 0.35, spin = reduce ? 0 : 0.35, drag = null, last = performance.now();
    let fit = { center: new THREE.Vector3(), radius: 1, car: false };

    function resize() {
        const w = container.clientWidth || 1, h = container.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        const fov = THREE.MathUtils.degToRad(camera.fov);
        const fitH = (fit.radius * (fit.car ? 1.05 : 1.12)) / Math.tan(fov / 2);
        const fitW = fitH / Math.min(1, camera.aspect);
        const dist = fit.car ? fitW * 1.05 : Math.max(fitH, fitW * 0.7);
        camera.position.set(fit.center.x, fit.center.y + (fit.car ? fit.radius * 0.55 : fit.radius * 0.08), fit.center.z + dist);
        camera.lookAt(fit.center);
        camera.updateProjectionMatrix();
    }

    function frame(t) {
        if (!alive) return;
        const dt = Math.min(0.05, (t - last) / 1000); last = t;
        if (!drag) angle += spin * dt;
        pivot.rotation.y = angle;
        renderer.render(scene, camera);
        raf = requestAnimationFrame(frame);
    }

    function clear() {
        if (!model) return;
        pivot.remove(model);
        model.traverse((o) => {
            if (o.isMesh) {
                o.geometry.dispose();
                [].concat(o.material).forEach((m) => { Object.values(m).forEach((v) => v && v.isTexture && v.dispose()); m.dispose(); });
            }
        });
        model = null;
    }

    function load(url, { car = false } = {}) {
        container.classList.add('is-loading');
        return new Promise((resolve) => loader.load(url, (g) => {
            if (!alive) return resolve(false);
            clear();
            model = g.scene;
            const box = new THREE.Box3().setFromObject(model);
            const c = box.getCenter(new THREE.Vector3());
            model.position.sub(new THREE.Vector3(c.x, 0, c.z));
            pivot.add(model);
            const sz = box.getSize(new THREE.Vector3());
            fit = { center: new THREE.Vector3(0, sz.y / 2, 0), radius: car ? Math.max(sz.x, sz.z) / 2 : sz.y / 2, car };
            resize();
            container.classList.remove('is-loading');
            resolve(true);
        }, undefined, () => { container.classList.remove('is-loading'); resolve(false); }));
    }

    const el = renderer.domElement;
    el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, a: angle }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => { if (drag) angle = drag.a + (e.clientX - drag.x) * 0.012; });
    const end = () => { drag = null; };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);

    const ro = new ResizeObserver(resize);
    ro.observe(container);
    raf = requestAnimationFrame(frame);

    return {
        load,
        dispose() {
            alive = false;
            cancelAnimationFrame(raf);
            ro.disconnect();
            clear();
            renderer.dispose();
            el.remove();
        },
    };
}
