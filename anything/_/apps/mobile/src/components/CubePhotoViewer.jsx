import React, { useRef, useEffect } from "react";
import { View, Dimensions, Platform } from "react-native";
import { GLView } from "expo-gl";
import * as THREE from "three";
import { Renderer } from "expo-three";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from "react-native-reanimated";

const { width: screenWidth } = Dimensions.get("window");

export default function CubePhotoViewer({
  photos = [],
  size = screenWidth - 40,
}) {
  const rotationY = useSharedValue(0);
  const savedRotationY = useSharedValue(0);
  const sceneRef = useRef(null);
  const cubeRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);

  // Snap to nearest 90-degree increment
  const snapRotation = (rotation) => {
    const snapAngle = Math.PI / 2; // 90 degrees in radians
    const snapped = Math.round(rotation / snapAngle) * snapAngle;
    return snapped;
  };

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      // Convert horizontal drag to rotation
      const sensitivity = 0.01;
      rotationY.value = savedRotationY.value + event.translationX * sensitivity;
    })
    .onEnd(() => {
      // Snap to nearest 90-degree increment
      const snapped = snapRotation(rotationY.value);
      rotationY.value = withSpring(snapped, {
        damping: 15,
        stiffness: 100,
      });
      savedRotationY.value = snapped;
    });

  const onContextCreate = async (gl) => {
    const { drawingBufferWidth: width, drawingBufferHeight: height } = gl;

    // Create renderer
    const renderer = new Renderer({ gl });
    renderer.setSize(width, height);
    rendererRef.current = renderer;

    // Create scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    sceneRef.current = scene;

    // Create camera
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.z = 3;
    cameraRef.current = camera;

    // Create cube geometry
    const geometry = new THREE.BoxGeometry(1.5, 1.5, 1.5);

    // Load textures for each photo
    const materials = [];
    const textureLoader = new THREE.TextureLoader();

    // Ensure we have up to 6 photos (for all cube faces)
    const photoUrls = [...photos];
    while (photoUrls.length < 6) {
      photoUrls.push(null);
    }

    for (let i = 0; i < 6; i++) {
      if (photoUrls[i]) {
        try {
          const texture = await new Promise((resolve, reject) => {
            textureLoader.load(photoUrls[i], resolve, undefined, reject);
          });
          materials.push(new THREE.MeshBasicMaterial({ map: texture }));
        } catch (error) {
          console.error("Error loading texture:", error);
          materials.push(new THREE.MeshBasicMaterial({ color: 0x333333 }));
        }
      } else {
        materials.push(new THREE.MeshBasicMaterial({ color: 0x222222 }));
      }
    }

    const cube = new THREE.Mesh(geometry, materials);
    scene.add(cube);
    cubeRef.current = cube;

    // Add ambient light
    const ambientLight = new THREE.AmbientLight(0xffffff, 1);
    scene.add(ambientLight);

    // Animation loop
    const render = () => {
      if (cubeRef.current) {
        cubeRef.current.rotation.y = rotationY.value;
      }

      renderer.render(scene, camera);
      gl.endFrameEXP();
      requestAnimationFrame(render);
    };

    render();
  };

  // Fallback for web or low-performance devices
  if (Platform.OS === "web") {
    return (
      <View
        style={{
          width: size,
          height: size,
          backgroundColor: "#222",
          borderRadius: 12,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <View style={{ color: "#fff", fontSize: 14 }}>
          3D cube not available on web
        </View>
      </View>
    );
  }

  return (
    <GestureDetector gesture={panGesture}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: 12,
          overflow: "hidden",
        }}
      >
        <GLView style={{ flex: 1 }} onContextCreate={onContextCreate} />
      </View>
    </GestureDetector>
  );
}
