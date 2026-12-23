"use client";
import { Component, useEffect, useMemo, type ReactNode } from "react";
import { useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import * as T from "three";

export class SwordBoundary extends Component<{
  onFail: () => void;
  children: ReactNode;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const relicNames = ["Wado", "Sandai", "Enma"];

// Both scenes share the cached model but need independent transforms.
export function useSword(i: number) {
  const { nodes } = useGLTF("/models/arsenal.glb", false);
  return useMemo(() => {
    const name = relicNames[i];
    const body = nodes[name].clone();
    const cover = nodes[name + "Cover"].clone();
    for (const part of [body, cover])
      part.traverse((child) => {
        if (child instanceof T.Mesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
    return { body, cover };
  }, [nodes, i]);
}

export function ReflectionStudio() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const studio = new RoomEnvironment();
    const generator = new T.PMREMGenerator(gl);
    const reflected = generator.fromScene(studio, 0.035);
    const original = scene.environment;
    const intensity = scene.environmentIntensity;
    scene.environment = reflected.texture;
    scene.environmentIntensity = 0.65;
    studio.dispose();
    generator.dispose();
    return () => {
      scene.environment = original;
      scene.environmentIntensity = intensity;
      reflected.dispose();
    };
  }, [gl, scene]);
  return null;
}
