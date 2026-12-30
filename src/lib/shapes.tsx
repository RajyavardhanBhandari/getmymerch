import {
  Anchor, Bike, Camera, Cat, Code, Coffee, Crown, Dumbbell, Flame, Flower2, Gamepad2, GraduationCap,
  Headphones, Heart, Leaf, Lightbulb, Moon, Mountain, Music, Palette, PawPrint, Plane, Rocket, Smile,
  Sparkles, Star, Sun, Tent, TreePalm, Trophy, Umbrella, Zap, type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

// Icons come from Lucide, under the ISC licence, which allows printing and resale.
// The solid shapes are our own. Everything is drawn in a 100-unit box.

export type Shape = { id: string; name: string; aspect: number; /** Line icons can also be filled in. */ fillable?: boolean; draw: (color: string, filled: boolean) => ReactNode };

const icon = (id: string, name: string, Icon: LucideIcon, fillable = false): Shape => ({
  id, name, aspect: 1, fillable,
  draw: (color, filled) => <Icon width={100} height={100} color={color} fill={filled ? color : "none"} strokeWidth={1.9} />,
});
const solid = (id: string, name: string, d: string, aspect = 1): Shape => ({
  id, name, aspect, draw: (color) => <path d={d} fill={color} fillRule="evenodd" />,
});

const burst = (points: number, inner: number) => {
  const p = Array.from({ length: points * 2 }, (_, i) => {
    const a = (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 ? inner : 50;
    return `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${p.join("L")}Z`;
};

export const SHAPES: Shape[] = [
  solid("circle", "Circle", "M0 50a50 50 0 1 0 100 0a50 50 0 1 0-100 0Z"),
  solid("ring", "Ring", "M0 50a50 50 0 1 0 100 0a50 50 0 1 0-100 0ZM5 50a45 45 0 1 1 90 0a45 45 0 1 1-90 0Z"),
  solid("block", "Block", "M8 0H92Q100 0 100 8V92Q100 100 92 100H8Q0 100 0 92V8Q0 0 8 0Z", 2.4),
  solid("frame", "Frame", "M0 0H100V100H0ZM2 5H98V95H2Z", 2.4),
  solid("line", "Line", "M0 0H100V100H0Z", 24),
  solid("ribbon", "Ribbon", "M0 0H100L93 50L100 100H0L7 50Z", 4.2),
  solid("shield", "Shield", "M50 0L96 14V50C96 76 74 92 50 100C26 92 4 76 4 50V14Z", 0.92),
  solid("burst", "Burst", burst(20, 42)),
  solid("sun-rays", "Starburst", burst(12, 28)),
  icon("star", "Star", Star, true), icon("heart", "Heart", Heart, true), icon("zap", "Bolt", Zap, true),
  icon("coffee", "Coffee", Coffee), icon("crown", "Crown", Crown, true), icon("trophy", "Trophy", Trophy),
  icon("flame", "Flame", Flame, true), icon("rocket", "Rocket", Rocket), icon("mountain", "Mountain", Mountain, true),
  icon("sun", "Sun", Sun, true), icon("moon", "Moon", Moon, true), icon("sparkles", "Sparkles", Sparkles, true),
  icon("smile", "Smile", Smile), icon("music", "Music", Music), icon("headphones", "Headphones", Headphones),
  icon("camera", "Camera", Camera), icon("code", "Code", Code), icon("gamepad", "Gaming", Gamepad2),
  icon("graduation", "Graduation", GraduationCap), icon("lightbulb", "Idea", Lightbulb), icon("palette", "Art", Palette),
  icon("dumbbell", "Gym", Dumbbell), icon("bike", "Bike", Bike), icon("plane", "Travel", Plane, true),
  icon("tent", "Camp", Tent), icon("palm", "Beach", TreePalm), icon("anchor", "Anchor", Anchor),
  icon("umbrella", "Monsoon", Umbrella), icon("leaf", "Leaf", Leaf, true), icon("flower", "Flower", Flower2),
  icon("paw", "Paw", PawPrint, true), icon("cat", "Cat", Cat),
];

export const getShape = (id: string) => SHAPES.find((s) => s.id === id) ?? SHAPES[0]!;
