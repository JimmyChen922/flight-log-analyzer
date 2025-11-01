import React, { useRef, useEffect, useState } from 'react';
import { FlightPathPoint, DataPoint, AttitudeData, FlightInfo } from '../types';

// Forward-declare THREE to satisfy TypeScript before the script is loaded.
declare const THREE: any;

interface FlightPath3DProps {
    flightPath: FlightPathPoint[] | null;
    attitudeData: AttitudeData;
    syncTime: number | null;
    flightInfo: FlightInfo | null;
}

/**
 * DEBUGGING VERSION: "Hello, Cube!"
 * This component is simplified to its absolute minimum to test the core rendering pipeline.
 * It ignores all props and attempts to render a single, spinning green cube.
 * If this cube appears, the basic Three.js integration is working.
 * If not, the problem is more fundamental (e.g., canvas creation, DOM mounting, CSS conflict).
 */
export const FlightPath3D: React.FC<FlightPath3DProps> = () => {
    const mountRef = useRef<HTMLDivElement>(null);
    const [libsLoaded, setLibsLoaded] = useState(false);

    // Effect to poll for the core THREE.js library until it is available.
    useEffect(() => {
        const checkLibs = () => {
            if (typeof THREE !== 'undefined') {
                setLibsLoaded(true);
                return true;
            }
            return false;
        };

        if (checkLibs()) return;

        const interval = setInterval(() => {
            if (checkLibs()) {
                clearInterval(interval);
            }
        }, 100);

        return () => clearInterval(interval);
    }, []);

    // Effect for scene initialization.
    useEffect(() => {
        if (!libsLoaded || !mountRef.current) return;

        let isComponentMounted = true;
        let animationFrameId: number;
        const mountNode = mountRef.current; // Capture for cleanup to avoid stale reference issues.

        // 1. Scene setup
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x212121); // Dark gray background

        // 2. Camera setup
        const { clientWidth, clientHeight } = mountNode;
        const camera = new THREE.PerspectiveCamera(75, clientWidth / clientHeight, 0.1, 1000);
        camera.position.z = 5;

        // 3. Renderer setup
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(clientWidth, clientHeight);
        mountNode.appendChild(renderer.domElement);
        
        // 4. Create a simple, visible object (a spinning green cube)
        const geometry = new THREE.BoxGeometry(1.5, 1.5, 1.5);
        const material = new THREE.MeshBasicMaterial({ color: 0x00ff00 }); // Bright green, requires no light
        const cube = new THREE.Mesh(geometry, material);
        scene.add(cube);

        // 5. Animation loop
        const animate = () => {
            if (!isComponentMounted) return;
            animationFrameId = requestAnimationFrame(animate);
            
            cube.rotation.x += 0.01;
            cube.rotation.y += 0.01;
            
            renderer.render(scene, camera);
        };
        animate();
        
        // 6. Basic resize handler
        const handleResize = () => {
             if (!mountNode) return;
             const { width, height } = mountNode.getBoundingClientRect();
             if (width > 0 && height > 0) {
                camera.aspect = width / height;
                camera.updateProjectionMatrix();
                renderer.setSize(width, height);
             }
        };
        window.addEventListener('resize', handleResize);

        // 7. Cleanup logic
        return () => {
            isComponentMounted = false;
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', handleResize);
            
            // Check if renderer.domElement is still a child before removing
            if (mountNode && renderer.domElement && mountNode.contains(renderer.domElement)) {
                mountNode.removeChild(renderer.domElement);
            }
            renderer.dispose();
        };
    }, [libsLoaded]);

    return <div ref={mountRef} className="w-full h-[30rem] rounded-lg overflow-hidden" />;
};
