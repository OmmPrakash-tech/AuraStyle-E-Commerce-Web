import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Product } from '../../types';
import { RotateCw, Sparkles } from 'lucide-react';

interface Product3DViewerProps {
  product: Product;
}

export const Product3DViewer: React.FC<Product3DViewerProps> = ({ product }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const [isRotating, setIsRotating] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Scene setup
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0a0a, 0.15);

    // 2. Camera setup
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.z = 8;

    // 3. WebGL Renderer with high quality settings
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.innerHTML = ''; // clear any old children
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Studio lighting setup
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 1.8);
    mainLight.position.set(5, 5, 5);
    scene.add(mainLight);

    const fillLight = new THREE.DirectionalLight(0xd4af37, 0.7); // Subtle golden glow highlight
    fillLight.position.set(-5, -2, -5);
    scene.add(fillLight);

    const topLight = new THREE.SpotLight(0xffffff, 3, 15, Math.PI / 4, 0.5, 1);
    topLight.position.set(0, 6, 0);
    scene.add(topLight);

    // 5. Create specialized parametric geometries based on product category
    let geometry: THREE.BufferGeometry;
    let material: THREE.Material;

    const baseColor = new THREE.Color(product.modelColor || '#d4af37');

    if (product.id === '2') {
      // Monolith Chronograph Watch - Double ring torus knot represent crown mesh
      geometry = new THREE.TorusKnotGeometry(1.2, 0.4, 150, 20, 3, 4);
      material = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        roughness: 0.15,
        metalness: 0.9,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
        flatShading: true,
      });
    } else if (product.id === '4') {
      // Spatial Glasses - Sculpted curved futuristic shield geometry
      geometry = new THREE.TorusGeometry(1.4, 0.35, 16, 100);
      material = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        roughness: 0.05,
        metalness: 0.95,
        transmission: 0.6, // Glasslike transparency
        opacity: 0.9,
        transparent: true,
        clearcoat: 1.0,
      });
    } else if (product.category === 'Accessories' || product.category === 'Footwear') {
      // Leather Bag or Boot - Organic complex cylinder torus
      geometry = new THREE.TorusGeometry(1.3, 0.5, 30, 80);
      material = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        roughness: 0.35,
        metalness: 0.25,
        clearcoat: 0.5,
        clearcoatRoughness: 0.3,
      });
    } else {
      // Apparel (Coat, Gown) - Floating elegant crystalline octahedron
      geometry = new THREE.OctahedronGeometry(1.6, 2);
      material = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        roughness: 0.1,
        metalness: 0.7,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        flatShading: true, // creates luxury faceted gem cuts!
      });
    }

    const mainMesh = new THREE.Mesh(geometry, material);
    scene.add(mainMesh);

    // Add a floating halo wireframe to represent structural AI styling lines
    const wireframeGeom = geometry.clone();
    const wireframeMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.08,
    });
    const wireframeMesh = new THREE.Mesh(wireframeGeom, wireframeMat);
    wireframeMesh.scale.multiplyScalar(1.04);
    scene.add(wireframeMesh);

    // 6. Interaction logic: mouse drag rotation
    let isDragging = false;
    let previousMouseX = 0;
    let previousMouseY = 0;

    const handleMouseDown = (e: MouseEvent) => {
      isDragging = true;
      setIsRotating(true);
      previousMouseX = e.clientX;
      previousMouseY = e.clientY;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;

      const deltaX = e.clientX - previousMouseX;
      const deltaY = e.clientY - previousMouseY;

      mainMesh.rotation.y += deltaX * 0.007;
      mainMesh.rotation.x += deltaY * 0.007;
      wireframeMesh.rotation.y += deltaX * 0.007;
      wireframeMesh.rotation.x += deltaY * 0.007;

      previousMouseX = e.clientX;
      previousMouseY = e.clientY;
    };

    const handleMouseUp = () => {
      isDragging = false;
      setIsRotating(false);
    };

    // Attach mouse listeners directly to render canvas
    const domEl = renderer.domElement;
    domEl.addEventListener('mousedown', handleMouseDown);
    domEl.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    // Touch support for premium mobile gestures
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        isDragging = true;
        setIsRotating(true);
        previousMouseX = e.touches[0].clientX;
        previousMouseY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging || e.touches.length !== 1) return;
      const deltaX = e.touches[0].clientX - previousMouseX;
      const deltaY = e.touches[0].clientY - previousMouseY;

      mainMesh.rotation.y += deltaX * 0.007;
      mainMesh.rotation.x += deltaY * 0.007;
      wireframeMesh.rotation.y += deltaX * 0.007;
      wireframeMesh.rotation.x += deltaY * 0.007;

      previousMouseX = e.touches[0].clientX;
      previousMouseY = e.touches[0].clientY;
    };

    domEl.addEventListener('touchstart', handleTouchStart, { passive: true });
    domEl.addEventListener('touchmove', handleTouchMove, { passive: true });
    domEl.addEventListener('touchend', handleMouseUp);

    // 7. Animation Tick Loop
    let animationId: number;
    const tick = () => {
      // Gentle auto-spinning momentum when not dragging
      if (!isDragging) {
        mainMesh.rotation.y += 0.004;
        mainMesh.rotation.x += 0.002;
        wireframeMesh.rotation.y += 0.004;
        wireframeMesh.rotation.x += 0.002;
      }

      // Floating wave bobs
      const elapsed = Date.now() * 0.001;
      mainMesh.position.y = Math.sin(elapsed * 1.5) * 0.12;
      wireframeMesh.position.y = Math.sin(elapsed * 1.5) * 0.12;

      renderer.render(scene, camera);
      animationId = requestAnimationFrame(tick);
    };
    tick();

    // 8. Responsive resize handling with ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      if (!containerRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      renderer.setSize(width, height);
    });
    resizeObserver.observe(container);

    // 9. CLEAN RESOURCE DISPOSALS
    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
      domEl.removeEventListener('mousedown', handleMouseDown);
      domEl.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      domEl.removeEventListener('touchstart', handleTouchStart);
      domEl.removeEventListener('touchmove', handleTouchMove);
      domEl.removeEventListener('touchend', handleMouseUp);

      // Dispose of ThreeJS structures
      geometry.dispose();
      wireframeGeom.dispose();
      material.dispose();
      wireframeMat.dispose();
      renderer.dispose();
    };
  }, [product]);

  return (
    <div className="relative w-full h-[350px] md:h-[450px] bg-neutral-900/10 dark:bg-neutral-950/20 border border-neutral-150 dark:border-neutral-900/60 rounded-3xl overflow-hidden flex items-center justify-center select-none cursor-grab active:cursor-grabbing group">
      {/* Three WebGL viewport */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full z-10" />

      {/* Decorative guidelines */}
      <div className="absolute inset-x-6 top-6 flex justify-between z-20 pointer-events-none opacity-40">
        <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          AuraStudio 3D Configuration
        </span>
        <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-500 animate-pulse" />
          WebGL Active
        </span>
      </div>

      <div className="absolute inset-x-6 bottom-6 flex justify-between items-center z-20 pointer-events-none transition-all duration-300 group-hover:opacity-100 opacity-60">
        <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500 flex items-center gap-1.5">
          <RotateCw className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '6s' }} />
          Drag to Rotate Shape
        </span>
        <span className="text-[9px] font-mono border border-neutral-200 dark:border-neutral-800 px-2 py-0.5 rounded text-neutral-400">
          100% Scale
        </span>
      </div>
    </div>
  );
};
