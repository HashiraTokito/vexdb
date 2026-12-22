import { useEffect, useRef } from "react";
import * as THREE from "three";

interface VexScene3DProps {
  onReady?: () => void;
}

function createGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.28, "rgba(255,255,255,0.65)");
  grad.addColorStop(0.65, "rgba(255,255,255,0.12)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export function VexScene3D({ onReady }: VexScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x04060a, 0.048);

    const camera = new THREE.PerspectiveCamera(
      48,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, 9);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    // Lighting — Obsidian + Mint + Amber + Violet
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.45);
    scene.add(ambient);

    const mintLight = new THREE.PointLight(0x00f5a0, 32, 26);
    mintLight.position.set(-5, 4, 5);
    scene.add(mintLight);

    const violetLight = new THREE.PointLight(0xa855f7, 30, 26);
    violetLight.position.set(6, -3, 4);
    scene.add(violetLight);

    const amberLight = new THREE.PointLight(0xffb020, 22, 24);
    amberLight.position.set(0, 5, -3);
    scene.add(amberLight);

    // 1. Bokeh / Vector-Space Particle Field
    const particleCount = 1100;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const palette = [
      new THREE.Color("#00F5A0"),
      new THREE.Color("#A855F7"),
      new THREE.Color("#FFB020"),
      new THREE.Color("#E2E8F0"),
    ];

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 32;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 30;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 24 - 2;

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const glowTex = createGlowTexture();
    const particleMat = new THREE.PointsMaterial({
      size: 0.22,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // 2. HERO SCULPTURE — VexDB Forged Core Octahedron
    const heroGroup = new THREE.Group();
    const coreGeo = new THREE.OctahedronGeometry(1.65, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.92,
      roughness: 0.16,
      emissive: 0x00f5a0,
      emissiveIntensity: 0.18,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    heroGroup.add(coreMesh);

    const wireGeo = new THREE.IcosahedronGeometry(2.35, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x00f5a0,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    heroGroup.add(wireMesh);

    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(2.95, 0.018, 16, 120),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.5,
      })
    );
    ring1.rotation.x = Math.PI / 2.6;
    heroGroup.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(3.35, 0.012, 16, 120),
      new THREE.MeshBasicMaterial({
        color: 0xffb020,
        transparent: true,
        opacity: 0.35,
      })
    );
    ring2.rotation.y = Math.PI / 3;
    ring2.rotation.x = -Math.PI / 4;
    heroGroup.add(ring2);
    scene.add(heroGroup);

    // 3. LSM-TREE SCULPTURE — Stacked MemTable & SSTable Disks
    const lsmGroup = new THREE.Group();
    const layerColors = [0x00f5a0, 0xffb020, 0xf59e0b, 0xa855f7];
    const layerRadii = [1.25, 1.75, 2.2, 2.65];
    const lsmDisks: THREE.Mesh[] = [];

    layerRadii.forEach((r, idx) => {
      const diskGeo = new THREE.CylinderGeometry(r, r, 0.18, 48);
      const diskMat = new THREE.MeshStandardMaterial({
        color: 0x0b1220,
        metalness: 0.85,
        roughness: 0.22,
        emissive: layerColors[idx],
        emissiveIntensity: idx === 0 ? 0.45 : 0.22,
        transparent: true,
        opacity: 0.9,
      });
      const disk = new THREE.Mesh(diskGeo, diskMat);
      disk.position.y = 1.5 - idx * 1.05;
      lsmGroup.add(disk);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.022, 12, 64),
        new THREE.MeshBasicMaterial({
          color: layerColors[idx],
          transparent: true,
          opacity: 0.85,
        })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = disk.position.y;
      lsmGroup.add(rim);
      lsmDisks.push(disk);
    });
    lsmGroup.position.set(0, -14, -2);
    lsmGroup.visible = false;
    scene.add(lsmGroup);

    // 4. RAFT CLUSTER SCULPTURE — 3 Orbiting Consensus Nodes + Beams
    const raftGroup = new THREE.Group();
    const nodePositions = [
      new THREE.Vector3(0, 1.85, 0),
      new THREE.Vector3(-2.05, -1.25, 0.4),
      new THREE.Vector3(2.05, -1.25, -0.4),
    ];
    const raftNodes: THREE.Mesh[] = [];

    nodePositions.forEach((pos, idx) => {
      const nodeGeo = new THREE.DodecahedronGeometry(idx === 0 ? 0.72 : 0.58, 0);
      const nodeMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.9,
        roughness: 0.15,
        emissive: idx === 0 ? 0x00f5a0 : 0xffb020,
        emissiveIntensity: idx === 0 ? 0.55 : 0.28,
      });
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      node.position.copy(pos);
      raftGroup.add(node);
      raftNodes.push(node);
    });

    // Connect Raft nodes with glowing replication lines
    const raftPairs = [
      [0, 1],
      [0, 2],
      [1, 2],
    ];
    raftPairs.forEach(([a, b]) => {
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        nodePositions[a],
        nodePositions[b],
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x00f5a0,
        transparent: true,
        opacity: 0.55,
      });
      raftGroup.add(new THREE.Line(lineGeo, lineMat));
    });

    const raftHalo = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.015, 16, 100),
      new THREE.MeshBasicMaterial({
        color: 0x00f5a0,
        transparent: true,
        opacity: 0.35,
      })
    );
    raftGroup.add(raftHalo);
    raftGroup.position.set(0, -14, -2);
    raftGroup.visible = false;
    scene.add(raftGroup);

    // 5. HNSW VECTOR CONSTELLATION
    const hnswGroup = new THREE.Group();
    const vecPts: THREE.Vector3[] = [];
    for (let i = 0; i < 24; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 24);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 2.1 + (i % 3) * 0.45;
      const p = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
      vecPts.push(p);

      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(i < 5 ? 0.11 : 0.065, 12, 12),
        new THREE.MeshBasicMaterial({
          color: i < 5 ? 0x00f5a0 : 0xa855f7,
        })
      );
      dot.position.copy(p);
      hnswGroup.add(dot);
    }

    const edgeVertices: number[] = [];
    for (let i = 0; i < vecPts.length; i++) {
      for (let j = i + 1; j < vecPts.length; j++) {
        if (vecPts[i].distanceTo(vecPts[j]) < 1.85) {
          edgeVertices.push(
            vecPts[i].x,
            vecPts[i].y,
            vecPts[i].z,
            vecPts[j].x,
            vecPts[j].y,
            vecPts[j].z
          );
        }
      }
    }
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(edgeVertices, 3)
    );
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.38,
    });
    hnswGroup.add(new THREE.LineSegments(edgeGeo, edgeMat));
    hnswGroup.position.set(0, -14, -2);
    hnswGroup.visible = false;
    scene.add(hnswGroup);

    // Mouse & Scroll tracking
    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    let scrollTarget = 0;
    let scrollCurrent = 0;

    const handleMouseMove = (e: MouseEvent) => {
      mouse.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.targetY = -(e.clientY / window.innerHeight - 0.5) * 2;
    };

    const handleScroll = () => {
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      scrollTarget = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    };

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    handleScroll();

    onReady?.();

    const clock = new THREE.Clock();
    let rafId = 0;

    const smoothStep = (edge0: number, edge1: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
      return t * t * (3 - 2 * t);
    };

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      mouse.x += (mouse.targetX - mouse.x) * 0.05;
      mouse.y += (mouse.targetY - mouse.y) * 0.05;
      scrollCurrent += (scrollTarget - scrollCurrent) * 0.065;

      // Subtle camera parallax
      camera.position.x = mouse.x * 0.65;
      camera.position.y = mouse.y * 0.45;
      camera.lookAt(0, 0, 0);

      // Drift particles gently
      particles.rotation.y = t * 0.025 + scrollCurrent * 1.1;
      particles.rotation.x = scrollCurrent * 0.35;

      // Stage weights based on scroll progress (0..1)
      const heroW = 1 - smoothStep(0.14, 0.28, scrollCurrent);
      const lsmW =
        smoothStep(0.16, 0.28, scrollCurrent) *
        (1 - smoothStep(0.42, 0.54, scrollCurrent));
      const raftW =
        smoothStep(0.42, 0.54, scrollCurrent) *
        (1 - smoothStep(0.68, 0.8, scrollCurrent));
      const hnswW = smoothStep(0.68, 0.82, scrollCurrent);

      // 1. Hero Octahedron
      heroGroup.visible = heroW > 0.01;
      if (heroGroup.visible) {
        heroGroup.scale.setScalar(0.4 + heroW * 0.6);
        heroGroup.position.y = (1 - heroW) * 3.5;
        heroGroup.position.z = (1 - heroW) * -3;
        coreMesh.rotation.y = t * 0.42;
        coreMesh.rotation.x = t * 0.22;
        wireMesh.rotation.y = -t * 0.18;
        ring1.rotation.z = t * 0.25;
        ring2.rotation.z = -t * 0.2;
      }

      // 2. LSM-Tree Stacked Disks
      lsmGroup.visible = lsmW > 0.01;
      if (lsmGroup.visible) {
        lsmGroup.scale.setScalar(0.5 + lsmW * 0.5);
        lsmGroup.position.set(0, (1 - lsmW) * -2.2, -0.5);
        lsmGroup.rotation.y = t * 0.3;
        lsmGroup.rotation.x = 0.22;
        lsmDisks.forEach((d, idx) => {
          d.position.y = 1.5 - idx * 1.05 + Math.sin(t * 1.4 + idx) * 0.08;
        });
      }

      // 3. Raft 3-Node Ring
      raftGroup.visible = raftW > 0.01;
      if (raftGroup.visible) {
        raftGroup.scale.setScalar(0.5 + raftW * 0.5);
        raftGroup.position.set(0, (1 - raftW) * -2, -0.5);
        raftGroup.rotation.y = t * 0.28;
        raftNodes.forEach((n, idx) => {
          n.rotation.x = t * (0.4 + idx * 0.15);
          n.rotation.y = t * 0.5;
        });
      }

      // 4. HNSW Vector Constellation
      hnswGroup.visible = hnswW > 0.01;
      if (hnswGroup.visible) {
        hnswGroup.scale.setScalar(0.55 + hnswW * 0.45);
        hnswGroup.position.set(0, (1 - hnswW) * -2.5, -0.5);
        hnswGroup.rotation.y = t * 0.16;
        hnswGroup.rotation.x = Math.sin(t * 0.2) * 0.18;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      glowTex.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onReady]);

  return (
    <div
      ref={mountRef}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Ambient volumetric corner glows */}
      <div className="pointer-events-none absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-[#00F5A0]/10 blur-[140px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-[540px] w-[540px] rounded-full bg-[#A855F7]/12 blur-[150px]" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFB020]/5 blur-[130px]" />
    </div>
  );
}
