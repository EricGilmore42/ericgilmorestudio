const artworks = [
  {
    id: 18,
    title: "The Cowboy Takes a Smoke",
    year: 2026,
    medium: "Acrylic and Oil Stick",
    dimensions: '57.5" x 60.5"',
    price: 5000,
    sold: false,
    description: "",
    images: [
      "/images/cowboy-takes-smoke/cowboy-takes-smoke-header.jpg",
      "/images/cowboy-takes-smoke/cowboy-smoke-clean.jpg",
      "/images/cowboy-takes-smoke/IMG_1080.jpg",
      "/images/cowboy-takes-smoke/IMG_1081.jpg"
    ],
    thumbnail: "/images/cowboy-takes-smoke/cowboy-takes-smoke-header.jpg",
    placeholder: { color: "#b0a0a8", ratio: 1.03 }
  },
  {
    id: 17,
    title: "Please Just Leave",
    year: 2026,
    medium: "Oil, Acrylic, and House Paint on Unstretched Canvas",
    dimensions: '57.5" x 60.5"',
    price: 5000,
    sold: false,
    description: "",
    images: [
      "/images/please-just-leave/please-just-leave-header.jpg",
      "/images/please-just-leave/please-just-leave-clean.jpg",
      "/images/please-just-leave/IMG_0473.jpeg",
      "/images/please-just-leave/IMG_0474.jpeg"
    ],
    thumbnail: "/images/please-just-leave/please-just-leave-header.jpg",
    placeholder: { color: "#b0a0a8", ratio: 1.03 }
  },
  {
    id: 16,
    title: "Tokyo Racer",
    year: 2026,
    medium: "Oil, Acrylic, and House Paint",
    dimensions: '30" x 31"',
    price: 1000,
    sold: false,
    description: "",
    images: [
      "/images/tokyo-racer/tokyo-racer-header.jpg",
      "/images/tokyo-racer/tokyo-racer-clean.jpg",
      "/images/tokyo-racer/IMG_0234.jpeg",
      "/images/tokyo-racer/IMG_0236.jpeg",
      "/images/tokyo-racer/IMG_0249.jpeg"
    ],
    thumbnail: "/images/tokyo-racer/tokyo-racer-header.jpg",
    placeholder: { color: "#b0a0a8", ratio: 1.03 }
  },
  {
    id: 15,
    title: "Internal Noise",
    year: 2026,
    medium: "Acrylic, Oil Stick, Sand, Paste, Spray Paint, and Oops Paint",
    dimensions: '84.5" x 68"',
    price: 10000,
    sold: false,
    description: "",
    images: [
      "/images/internal-noise/internal-noise.JPG",
      "/images/internal-noise/internal-noise-clean.jpg",
      "/images/internal-noise/IMG_0105.jpeg",
      "/images/internal-noise/IMG_0106.jpeg",
      "/images/internal-noise/IMG_0107.jpeg",
      "/images/internal-noise/IMG_0108.jpeg",
      "/images/internal-noise/IMG_0109.jpeg"
    ],
    thumbnail: "/images/internal-noise/internal-noise.JPG",
    placeholder: { color: "#a9abae", ratio: 1.42 }
  },
  {
    id: 14,
    title: "El Paso",
    year: 2026,
    medium: "Acrylic, Oil, and Oops Paint",
    dimensions: '50" x 36"',
    price: 800,
    sold: true,
    description: "",
    images: [
      "/images/el-paso/el_paso.PNG",
      "/images/el-paso/el-paso-clean.jpg",
      "/images/el-paso/IMG_1894.jpeg",
      "/images/el-paso/IMG_1895.jpeg",
      "/images/el-paso/IMG_1896.jpeg"
    ],
    thumbnail: "/images/el-paso/el_paso.PNG",
    placeholder: { color: "#c25c3a", ratio: 1.39 }
  },
  {
    id: 13,
    title: "Cowgirl One",
    year: 2026,
    medium: "Spray Paint, Acrylic, and Wax",
    dimensions: '9" x 12"',
    price: 250,
    sold: false,
    description: "",
    images: [
      "/images/cowgirl-drawings/purple-bottom-cowgirl.jpeg",
      "/images/cowgirl-drawings/purple-bottom-cowgirl-clean.jpg"
    ],
    thumbnail: "/images/cowgirl-drawings/purple-bottom-cowgirl.jpeg",
    placeholder: { color: "#8a7ab0", ratio: 1.33 }
  },
  {
    id: 12,
    title: "Cowgirl Two",
    year: 2026,
    medium: "Spray Paint, Acrylic, and Wax",
    dimensions: '9" x 12"',
    price: 250,
    sold: true,
    description: "",
    images: [
      "/images/cowgirl-drawings/pink-eye-cowgirl.jpeg",
      "/images/cowgirl-drawings/pink-eye-cowgirl-clean.jpg"
    ],
    thumbnail: "/images/cowgirl-drawings/pink-eye-cowgirl.jpeg",
    placeholder: { color: "#d8c8c8", ratio: 1.33 }
  },
  {
    id: 11,
    title: "Facing Sound V4",
    year: 2026,
    medium: "Acrylic, Oil Stick, Sand, Paste, and Spray Paint",
    dimensions: '84.5" x 48.75"',
    price: 1500,
    sold: false,
    description: "",
    images: [
      "/images/facing-sound-v4/facing-sound-v4.jpeg",
      "/images/facing-sound-v4/facing-sound-v4-clean.jpg",
      "/images/facing-sound-v4/IMG_1415.jpeg",
      "/images/facing-sound-v4/IMG_1417.jpeg",
      "/images/facing-sound-v4/IMG_1418.jpeg"
    ],
    thumbnail: "/images/facing-sound-v4/facing-sound-v4.jpeg",
    placeholder: { color: "#b0aac0", ratio: 1 }
  },
  {
    id: 10,
    title: "Facing Sound V3",
    year: 2026,
    medium: "Acrylic, Oil Stick, Sand, Paste, and Spray Paint",
    dimensions: '84.5" x 48.75"',
    price: 1500,
    sold: true,
    description: "",
    images: [
      "/images/facing-sound-v3/facing-sound-v3-header.jpg",
      "/images/facing-sound-v3/facing-sound-v3-clean.jpg",
      "/images/facing-sound-v3/IMG_1062.jpeg",
      "/images/facing-sound-v3/IMG_1063.jpeg",
      "/images/facing-sound-v3/IMG_1064.jpeg"
    ],
    thumbnail: "/images/facing-sound-v3/facing-sound-v3-header.jpg",
    placeholder: { color: "#b8b4c2", ratio: 1 }
  },
  {
    id: 9,
    title: "Facing Sound V2",
    year: 2026,
    medium: "Acrylic, Sand, Paste, and Spray Paint",
    dimensions: '84.5" x 48.75"',
    price: 1500,
    sold: false,
    description: "",
    images: [
      "/images/facing-sound-v2/facing-sound-v2-header.jpg",
      "/images/facing-sound-v2/facing-sound-v2-clean.jpg",
      "/images/facing-sound-v2/IMG_0529.jpeg",
      "/images/facing-sound-v2/IMG_0530.jpeg",
      "/images/facing-sound-v2/IMG_0532.jpeg",
      "/images/facing-sound-v2/IMG_0533.jpeg"
    ],
    thumbnail: "/images/facing-sound-v2/facing-sound-v2-header.jpg",
    placeholder: { color: "#c4c2d6", ratio: 1 }
  },
  {
    id: 8,
    title: "Facing Sound V1",
    year: 2026,
    medium: "Acrylic, Sand, Paste, and Spray Paint",
    dimensions: '84.5" x 48.75"',
    price: 1500,
    sold: false,
    description: "",
    images: [
      "/images/facing-sound-v1/Facing-Sound-V1-Header.jpg",
      "/images/facing-sound-v1/facing-sound-v1-clean.jpg",
      "/images/facing-sound-v1/IMG_0281.jpeg",
      "/images/facing-sound-v1/IMG_0282.jpeg",
      "/images/facing-sound-v1/IMG_0283.jpeg",
      "/images/facing-sound-v1/IMG_0285.jpeg"
    ],
    thumbnail: "/images/facing-sound-v1/Facing-Sound-V1-Header.jpg",
    placeholder: { color: "#a0a8b0", ratio: 1 }
  },
  {
    id: 1,
    title: "Cowgirl",
    year: 2026,
    medium: "Acrylic and Spray Paint",
    dimensions: '28.5” x 58.5”',
    price: 1100,
    sold: false,
    description: "",
    images: [
      "/images/Cowgirl/Cowgirl-header.jpg",
      "/images/Cowgirl/cowgirl-clean.jpg",
      "/images/Cowgirl/IMG_0033.jpeg",
      "/images/Cowgirl/IMG_0034.jpeg",
      "/images/Cowgirl/IMG_0035.jpeg",
      "/images/Cowgirl/IMG_0036.jpeg"
    ],
    thumbnail: "/images/Cowgirl/Cowgirl-header.jpg",
    placeholder: { color: "#c8a86a", ratio: 1 }
  },
  {
    id: 2,
    title: "Into the Void",
    year: 2026,
    medium: "Acrylic, Oil, and Spray Paint",
    dimensions: '84.5" × 48.75"',
    price: 1500,
    sold: false,
    description: "",
    images: [
      "/images/dragon-in-void/dragon-in-void-header.jpeg",
      "/images/dragon-in-void/into-the-void-clean.jpg",
      "/images/dragon-in-void/IMG_9943.jpeg",
      "/images/dragon-in-void/IMG_9945.jpeg",
      "/images/dragon-in-void/IMG_9946.jpeg"
    ],
    thumbnail: "/images/dragon-in-void/dragon-in-void-header.jpeg",
    placeholder: { color: "#9ab3c8", ratio: 1 }
  },
  {
    id: 7,
    title: "Leopard Smells Blood",
    year: 2025,
    medium: "Acrylic and Oil Stick",
    dimensions: '17" x 17"',
    price: 450,
    sold: false,
    description: "",
    images: [
      "/images/pink-lepord/pink-lepord-header.jpeg",
      "/images/pink-lepord/leopard-clean.jpg"
    ],
    thumbnail: "/images/pink-lepord/pink-lepord-header.jpeg",
    placeholder: { color: "#e8b0c0", ratio: 1 }
  },
  {
    id: 5,
    title: "Cowboy",
    year: 2025,
    medium: "Acrylic, Oil, Model Paste, and Spray Paint",
    dimensions: '72" x 48"',
    price: 1300,
    sold: true,
    description: "",
    images: [
      "/images/cowboy-bang-gun/cowboy-header.jpeg",
      "/images/cowboy-bang-gun/cowboy-clean.jpg",
      "/images/cowboy-bang-gun/IMG_9463.jpeg",
      "/images/cowboy-bang-gun/IMG_9464.jpeg",
      "/images/cowboy-bang-gun/IMG_9465.jpeg"
    ],
    thumbnail: "/images/cowboy-bang-gun/cowboy-header.jpeg",
    placeholder: { color: "#c8a870", ratio: 1 }
  },
  {
    id: 4,
    title: "Taming Temptation",
    year: 2025,
    medium: "Acrylic, Oil Pastel, and Spray Paint",
    dimensions: "",
    price: 1500,
    sold: true,
    description: "",
    images: [
      "/images/geisha-dragon/geisha-dragon-header.jpg",
      "/images/geisha-dragon/taming-temptation-clean.jpg"
    ],
    thumbnail: "/images/geisha-dragon/geisha-dragon-header.jpg",
    placeholder: { color: "#c8b0a0", ratio: 1 }
  },
  {
    id: 3,
    title: "Girl in the Night",
    year: 2024,
    medium: "Acrylic, Oil, and Spray Paint",
    dimensions: '17" x 17"',
    price: 450,
    sold: false,
    description: "",
    images: [
      "/images/girl-in-night/girl-in-night-header.jpg",
      "/images/girl-in-night/girl-in-night-clean.jpg",
      "/images/girl-in-night/IMG_9550.jpg"
    ],
    thumbnail: "/images/girl-in-night/girl-in-night-header.jpg",
    placeholder: { color: "#b8a8c0", ratio: 1 }
  }
];
