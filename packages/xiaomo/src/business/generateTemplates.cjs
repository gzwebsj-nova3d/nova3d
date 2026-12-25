const fs = require('fs');
const path = require('path');
const PRIMITIVES = ['box', 'sphere', 'cylinder', 'cone', 'icosphere', 'wedge', 'torus', 'capsule', 'ribbon'];
function randomRange(min, max) {
  return Math.random() * (max - min) + min;
}
function randomColor() {
  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#F1948A', '#82E0AA', '#85C1E9', '#F0B27A', '#D7BDE2', '#6B5B95', '#88B04B', '#F7CAC9', '#92A8D1', '#955251', '#B565A6', '#00CED1', '#FF1493', '#FF4500', '#00BFFF', '#20B2AA', '#6495ED', '#FF6347', '#FF1493', '#32CD32', '#00FFFF', '#FFA500', '#8B0000', '#006400', '#4B0082', '#DA70D6', '#FFD700', '#800080', '#2F4F4F'];
  return colors[Math.floor(Math.random() * colors.length)];
}
function randomVec3() {
  return [randomRange(-2, 2), randomRange(0.5, 5), randomRange(-2, 2)];
}
const SCENE_CATEGORIES = [
  { name: 'nature', keywords: ['森林', '花园', '自然', '植物', '树木', '草地', '山水', '田园', '公园'] },
  { name: 'architecture', keywords: ['建筑', '房屋', '城堡', '现代', '古典', '别墅', '公寓', '摩天大楼', '宫殿', '教堂'] },
  { name: 'vehicles', keywords: ['汽车', '坦克', '飞船', '火箭', '赛车', '跑车', '卡车', '飞机', '火车', '摩托车'] },
  { name: 'characters', keywords: ['机器人', '玩偶', '人物', '角色', '动物', '猫', '狗', '羊驼', '哪吒', '娃娃'] },
  { name: 'industrial', keywords: ['工厂', '机械', '散热器', '机床', '管道', '齿轮', '引擎', '车间', '设备', '金属'] },
  { name: 'interior', keywords: ['客厅', '卧室', '餐厅', '厨房', '办公室', '书房', '走廊', '楼梯', '阳台', '露台'] },
  { name: 'fantasy', keywords: ['魔法', '奇幻', '龙', '精灵', '恶魔', '天使', '水晶', '宝石', '传送门', '异世界'] },
  { name: 'cyberpunk', keywords: ['赛博朋克', '未来', '霓虹', '高科技', '城市', '网络', '虚拟', '机器人', '无人机', '全息'] },
  { name: 'water', keywords: ['海洋', '湖泊', '河流', '瀑布', '海浪', '冰山', '水族馆', '泳池', '温泉', '雨水'] },
  { name: 'space', keywords: ['太空', '星球', '星系', '黑洞', '星云', '宇宙', '卫星', '月球', '火星', '空间站'] },
  { name: 'winter', keywords: ['雪景', '冬天', '冰雪', '雪人', '冰雕', '滑雪', '雪松', '霜冻', '北极', '冰川'] },
  { name: 'summer', keywords: ['海滩', '夏日', '阳光', '沙滩', '泳池', '椰子', '棕榈', '热带', '度假', '海洋'] },
  { name: 'urban', keywords: ['城市', '街道', '广场', '高楼', '桥梁', '隧道', '地铁', '机场', '港口', '夜市'] }
];
function generateBasicTemplate(category, templateIndex) {
  const objects = [];
  const templates = {
    nature: () => {
      objects.push({geometry: 'cylinder', position: [0, 2, 0], scale: [0.8, 4, 0.8], color: '#2D4C1E', roughness: 0.9});
      objects.push({geometry: 'cone', position: [0, 4.5, 0], scale: [2, 2, 2], color: '#228B22', roughness: 0.85});
      objects.push({geometry: 'cone', position: [2, 4.2, 0], scale: [1.5, 1.5, 1.5], color: '#32CD32'});
      objects.push({geometry: 'cone', position: [-2, 4.0, 0], scale: [1.5, 1.5, 1.5], color: '#228B22'});
      objects.push({geometry: 'sphere', position: [0, 5.5, 0], scale: [0.5, 0.5, 0.5], color: '#87CEEB', roughness: 0.95});
      objects.push({geometry: 'box', position: [0, 1, 0], scale: [10, 0.3, 10], color: '#8B7355', roughness: 0.9});
      for (let i = -4; i <= 4; i++) {
        objects.push({geometry: 'cylinder', position: [i * 1.5, 1.5, 0], scale: [0.3, 1, 0.3], color: '#6B4F2A', roughness: 0.95});
      }
    },
    architecture: () => {
      objects.push({geometry: 'box', position: [0, 1.5, 0], scale: [8, 6, 8], color: '#4A5568', roughness: 0.8});
      objects.push({geometry: 'box', position: [0, 5.5, 0], scale: [7.5, 1.5, 7.5], color: '#2D3748', roughness: 0.9});
      objects.push({geometry: 'box', position: [0, 6.2, 0], scale: [6, 0.4, 6], color: '#1A202C', roughness: 0.95});
      objects.push({geometry: 'cone', position: [0, 7.2, 0], scale: [3, 2, 3], color: '#A0522D', roughness: 0.85});
      objects.push({geometry: 'box', position: [-2, 2.5, 0], scale: [0.5, 2.5, 0.5], color: '#4A5568', roughness: 0.8});
      objects.push({geometry: 'box', position: [2, 2.5, 0], scale: [0.5, 2.5, 0.5], color: '#4A5568', roughness: 0.8});
      objects.push({geometry: 'box', position: [-2, 5.5, 0], scale: [0.3, 0.6, 0.3], color: '#E2E8F0', roughness: 0.7});
      objects.push({geometry: 'box', position: [2, 5.5, 0], scale: [0.3, 0.6, 0.3], color: '#E2E8F0', roughness: 0.7});
    },
    vehicles: () => {
      objects.push({geometry: 'box', position: [0, 0.8, 0], scale: [5, 1.5, 2], color: '#1A1A2E', metallic: 0.6, roughness: 0.3});
      objects.push({geometry: 'box', position: [0, 1.3, 0], scale: [3.5, 1.5, 1.8], color: '#16213E', metallic: 0.7, roughness: 0.25});
      objects.push({geometry: 'cylinder', position: [-1.5, 0.4, 1], scale: [0.6, 0.3, 0.6], color: '#000000', rotation: [0, 0, 90], roughness: 0.9});
      objects.push({geometry: 'cylinder', position: [1.5, 0.4, 1], scale: [0.6, 0.3, 0.6], color: '#000000', rotation: [0, 0, 90], roughness: 0.9});
      objects.push({geometry: 'box', position: [-1.5, 0.9, 1], scale: [0.4, 0.1, 0.2], color: '#F59E0B', emissive: '#FBBF24', roughness: 0.3});
      objects.push({geometry: 'box', position: [1.5, 0.9, 1], scale: [0.4, 0.1, 0.2], color: '#F59E0B', emissive: '#FBBF24', roughness: 0.3});
      objects.push({geometry: 'sphere', position: [0, 5, 0], scale: [0.5, 0.5, 0.5], color: '#000000', roughness: 0.95});
    },
    characters: () => {
      objects.push({geometry: 'cylinder', position: [0, 1.5, 0], scale: [0.6, 3, 0.6], color: '#FCD34D', roughness: 0.8});
      objects.push({geometry: 'sphere', position: [0, 1, 0], scale: [0.5, 0.5, 0.5], color: '#7C3AED', roughness: 0.7});
      objects.push({geometry: 'cone', position: [0, 2.5, 0], scale: [1.8, 1.8, 1.8], color: '#F472B6', roughness: 0.75});
      objects.push({geometry: 'box', position: [0, 3.5, 0], scale: [1.5, 1.2, 1.5], color: '#FBCFE8', roughness: 0.7});
      objects.push({geometry: 'cylinder', position: [-0.8, 3.2, 0], scale: [0.4, 1, 0.4], color: '#FCD34D', rotation: [0, 0, -15]});
      objects.push({geometry: 'cylinder', position: [0.8, 3.2, 0], scale: [0.4, 1, 0.4], color: '#FCD34D', rotation: [0, 0, 15]});
      objects.push({geometry: 'sphere', position: [-1.2, 2.5, 0], scale: [0.4, 0.4, 0.4], color: '#FCD34D'});
      objects.push({geometry: 'sphere', position: [1.2, 2.5, 0], scale: [0.4, 0.4, 0.4], color: '#FCD34D'});
    },
    industrial: () => {
      objects.push({geometry: 'box', position: [0, 0.5, 0], scale: [6, 4, 6], color: '#4A5568', roughness: 0.85});
      objects.push({geometry: 'box', position: [0, 1.5, 0], scale: [4, 0.3, 4], color: '#1F2937', roughness: 0.9});
      objects.push({geometry: 'cylinder', position: [-1.5, 1.5, 0], scale: [0.6, 2, 0.6], color: '#6B7280', roughness: 0.7});
      objects.push({geometry: 'cylinder', position: [1.5, 1.5, 0], scale: [0.6, 2, 0.6], color: '#6B7280', roughness: 0.7});
      objects.push({geometry: 'box', position: [-1.5, 2.2, 0], scale: [0.8, 0.2, 0.8], color: '#9CA3AF', roughness: 0.6});
      objects.push({geometry: 'box', position: [1.5, 2.2, 0], scale: [0.8, 0.2, 0.8], color: '#9CA3AF', roughness: 0.6});
      objects.push({geometry: 'cone', position: [0, 3.5, 0], scale: [2, 2, 2], color: '#4B5563', roughness: 0.8});
      objects.push({geometry: 'torus', position: [0, 1.8, 0], scale: [1.5, 1.5, 1.5], color: '#4A5568', roughness: 0.85});
    },
    interior: () => {
      objects.push({geometry: 'box', position: [0, -0.05, 0], scale: [12, 0.1, 10], color: '#D1D5DB', roughness: 0.5});
      objects.push({geometry: 'box', position: [-5, 2, 0], scale: [0.2, 4, 8], color: '#E5E7EB', roughness: 0.85});
      objects.push({geometry: 'box', position: [5, 2, 0], scale: [0.2, 4, 6], color: '#E5E7EB', roughness: 0.85});
      objects.push({geometry: 'box', position: [0, 1.5, 0], scale: [4, 0.8, 4], color: '#9CA3AF', roughness: 0.7});
      objects.push({geometry: 'cylinder', position: [0, 1, 0], scale: [1.2, 0.8, 1.2], color: '#FCD34D', roughness: 0.6});
      objects.push({geometry: 'cone', position: [0, 3, 0], scale: [2, 2, 2], color: '#8B5CF6', roughness: 0.7});
      objects.push({geometry: 'box', position: [-2, 0.8, 0], scale: [3, 0.3, 3], color: '#4A5568', roughness: 0.75});
      objects.push({geometry: 'box', position: [2, 0.8, 0], scale: [3, 0.3, 3], color: '#4A5568', roughness: 0.75});
    },
    fantasy: () => {
      objects.push({geometry: 'sphere', position: [0, 5, 0], scale: [2, 2, 2], color: '#1A1A2E', metallic: 0.5, roughness: 0.4});
      objects.push({geometry: 'cone', position: [0, 7, 0], scale: [3, 3, 3], color: '#7C3AED', metallic: 0.6, roughness: 0.3});
      objects.push({geometry: 'torus', position: [0, 5.5, 0], scale: [2.5, 2.5, 2.5], color: '#A78BFA', metallic: 0.5, roughness: 0.35});
      objects.push({geometry: 'sphere', position: [0, 6.5, 0.5], scale: [1, 1, 1], color: '#22D3EE', metallic: 0.3, roughness: 0.2, emissive: '#22D3EE'});
      objects.push({geometry: 'box', position: [-2, 3, 0], scale: [0.5, 2, 0.5], color: '#6B7280', roughness: 0.7});
      objects.push({geometry: 'box', position: [2, 3, 0], scale: [0.5, 2, 0.5], color: '#6B7280', roughness: 0.7});
      objects.push({geometry: 'cone', position: [-2, 7.5, 0], scale: [1.5, 1.5, 1.5], color: '#F472B6', roughness: 0.75});
      objects.push({geometry: 'cone', position: [2, 7.5, 0], scale: [1.5, 1.5, 1.5], color: '#F472B6', roughness: 0.75});
    },
    cyberpunk: () => {
      objects.push({geometry: 'box', position: [0, 0.5, 0], scale: [10, 5, 10], color: '#0F172A', metallic: 0.8, roughness: 0.2});
      objects.push({geometry: 'box', position: [0, 1, 0], scale: [8, 0.2, 8], color: '#1E3A8A', metallic: 0.9, roughness: 0.15});
      objects.push({geometry: 'box', position: [-3, 0.8, 0], scale: [0.3, 4, 0.3], color: '#0EA5E9', metallic: 0.95, roughness: 0.1, emissive: '#0EA5E9'});
      objects.push({geometry: 'box', position: [3, 0.8, 0], scale: [0.3, 4, 0.3], color: '#0EA5E9', metallic: 0.95, roughness: 0.1, emissive: '#0EA5E9'});
      objects.push({geometry: 'cylinder', position: [0, 2, 0], scale: [1.5, 3, 1.5], color: '#1E40AF', metallic: 0.7, roughness: 0.25});
      objects.push({geometry: 'box', position: [0, 5, 0], scale: [0.5, 0.5, 0.5], color: '#F59E0B', emissive: '#F59E0B', roughness: 0.3});
      objects.push({geometry: 'cone', position: [-3, 6, 0], scale: [1.5, 1.5, 1.5], color: '#EC4899', roughness: 0.6});
      objects.push({geometry: 'cone', position: [3, 6, 0], scale: [1.5, 1.5, 1.5], color: '#EC4899', roughness: 0.6});
    },
    water: () => {
      objects.push({geometry: 'box', position: [0, -0.1, 0], scale: [20, 0.2, 20], color: '#38BDF8', roughness: 0.95});
      objects.push({geometry: 'cone', position: [0, 3, 0], scale: [6, 6, 6], color: '#0EA5E9', roughness: 0.9});
      objects.push({geometry: 'sphere', position: [0, 9, 0], scale: [1.5, 1.5, 1.5], color: '#0EA5E9', roughness: 0.95});
      objects.push({geometry: 'cylinder', position: [-4, 1.5, 0], scale: [0.8, 3, 0.8], color: '#1E40AF', roughness: 0.85});
      objects.push({geometry: 'cylinder', position: [4, 1.5, 0], scale: [0.8, 3, 0.8], color: '#1E40AF', roughness: 0.85});
      objects.push({geometry: 'box', position: [0, 1.8, 0], scale: [3, 0.3, 3], color: '#0C4A6E', roughness: 0.9});
      objects.push({geometry: 'cone', position: [-2, 4.5, 0], scale: [2, 2, 2], color: '#7DD3FC', roughness: 0.85});
      objects.push({geometry: 'cone', position: [2, 4.5, 0], scale: [2, 2, 2], color: '#7DD3FC', roughness: 0.85});
    },
    space: () => {
      objects.push({geometry: 'sphere', position: [0, 10, 0], scale: [5, 5, 5], color: '#000000', roughness: 0.95});
      objects.push({geometry: 'cone', position: [0, 15, 0], scale: [3, 3, 3], color: '#1E3A8A', roughness: 0.8});
      objects.push({geometry: 'sphere', position: [0, 18, 0], scale: [1, 1, 1], color: '#38BDF8', metallic: 0.4, roughness: 0.2, emissive: '#38BDF8'});
      objects.push({geometry: 'box', position: [-3, 5, 0], scale: [2, 1, 2], color: '#4B5563', roughness: 0.7});
      objects.push({geometry: 'box', position: [3, 5, 0], scale: [2, 1, 2], color: '#4B5563', roughness: 0.7});
      objects.push({geometry: 'cone', position: [-3, 12, 0], scale: [2, 2, 2], color: '#A855F7', roughness: 0.75});
      objects.push({geometry: 'cone', position: [3, 12, 0], scale: [2, 2, 2], color: '#A855F7', roughness: 0.75});
      objects.push({geometry: 'sphere', position: [0, 8, 0], scale: [0.5, 0.5, 0.5], color: '#F59E0B', roughness: 0.9});
    },
    winter: () => {
      objects.push({geometry: 'box', position: [0, -0.05, 0], scale: [30, 0.1, 30], color: '#F8FAFC', roughness: 0.98});
      objects.push({geometry: 'cone', position: [0, 5, 0], scale: [4, 8, 4], color: '#E2E8F0', roughness: 0.95});
      objects.push({geometry: 'sphere', position: [0, 13, 0], scale: [1, 1, 1], color: '#CBD5E1', roughness: 0.98});
      objects.push({geometry: 'cylinder', position: [-3, 3, 0], scale: [0.6, 4, 0.6], color: '#64748B', roughness: 0.9});
      objects.push({geometry: 'cylinder', position: [3, 3, 0], scale: [0.6, 4, 0.6], color: '#64748B', roughness: 0.9});
      objects.push({geometry: 'cone', position: [-2, 6, 0], scale: [1.5, 1.5, 1.5], color: '#BFDBFE', roughness: 0.92});
      objects.push({geometry: 'cone', position: [2, 6, 0], scale: [1.5, 1.5, 1.5], color: '#BFDBFE', roughness: 0.92});
      objects.push({geometry: 'cone', position: [0, 6, 0], scale: [1.5, 1.5, 1.5], color: '#BFDBFE', roughness: 0.92});
    },
    summer: () => {
      objects.push({geometry: 'box', position: [0, -0.05, 0], scale: [25, 0.1, 25], color: '#FED7AA', roughness: 0.9});
      objects.push({geometry: 'cone', position: [0, 4, 0], scale: [5, 6, 5], color: '#FDBA74', roughness: 0.85});
      objects.push({geometry: 'sphere', position: [0, 10, 0], scale: [2, 2, 2], color: '#F59E0B', metallic: 0.3, roughness: 0.2});
      objects.push({geometry: 'cylinder', position: [-4, 2, 0], scale: [0.8, 3, 0.8], color: '#78350F', roughness: 0.8});
      objects.push({geometry: 'cylinder', position: [4, 2, 0], scale: [0.8, 3, 0.8], color: '#78350F', roughness: 0.8});
      objects.push({geometry: 'box', position: [0, 2.5, 0], scale: [3, 0.5, 3], color: '#92400E', roughness: 0.85});
      objects.push({geometry: 'cone', position: [-3, 5, 0], scale: [2, 2, 2], color: '#FCD34D', roughness: 0.8});
      objects.push({geometry: 'cone', position: [3, 5, 0], scale: [2, 2, 2], color: '#FCD34D', roughness: 0.8});
    },
    urban: () => {
      objects.push({geometry: 'box', position: [0, 0.05, 0], scale: [50, 0.1, 50], color: '#374151', roughness: 0.95});
      objects.push({geometry: 'box', position: [-20, 0.1, 0], scale: [2, 0.3, 2], color: '#9CA3AF', roughness: 0.9});
      objects.push({geometry: 'box', position: [20, 0.1, 0], scale: [2, 0.3, 2], color: '#9CA3AF', roughness: 0.9});
      objects.push({geometry: 'box', position: [-15, 3, 0], scale: [1.5, 15, 1.5], color: '#1E3A8A', roughness: 0.85});
      objects.push({geometry: 'box', position: [15, 3, 0], scale: [1.5, 15, 1.5], color: '#1E3A8A', roughness: 0.85});
      objects.push({geometry: 'box', position: [-15, 18, 0], scale: [1.2, 0.8, 1.2], color: '#38BDF8', metallic: 0.7, roughness: 0.2});
      objects.push({geometry: 'box', position: [15, 18, 0], scale: [1.2, 0.8, 1.2], color: '#38BDF8', metallic: 0.7, roughness: 0.2});
      objects.push({geometry: 'cone', position: [-10, 6, 0], scale: [2, 2, 2], color: '#F59E0B', roughness: 0.7});
      objects.push({geometry: 'cone', position: [10, 6, 0], scale: [2, 2, 2], color: '#F59E0B', roughness: 0.7});
    }
  };
  const generator = templates[category];
  if (generator) {
    generator();
  } else {
    objects.push({geometry: 'box', position: [0, 1.5, 0], scale: [6, 4, 6], color: '#4A5568', roughness: 0.8});
    objects.push({geometry: 'cone', position: [0, 5, 0], scale: [3, 3, 3], color: '#9CA3AF', roughness: 0.75});
    objects.push({geometry: 'sphere', position: [0, 7, 0], scale: [1, 1, 1], color: '#CBD5E1', roughness: 0.9});
  }
  return {
    cameraDistance: 8 + Math.floor(Math.random() * 8),
    background: '#' + Math.floor(Math.random() * 0xFFFFFF).toString(16).padStart(6, '0').toUpperCase(),
    fog: '#' + Math.floor(Math.random() * 0xFFFFFF).toString(16).padStart(6, '0').toUpperCase(),
    ambient: 0.3 + Math.random() * 0.4,
    build: () => objects
  };
}
function generateVariant(template, variantIndex) {
  const objects = template.build();
  const variantTypes = [
    () => { objects.push({geometry: 'sphere', position: [Math.random()*3, Math.random()*3+5, Math.random()*3], scale: [0.8, 0.8, 0.8], color: '#FCD34D', roughness: 0.85}); objects.push({geometry: 'cone', position: [Math.random()*3, Math.random()*3+8, Math.random()*3], scale: [1.2, 1.2, 1.2], color: '#A78BFA', roughness: 0.75}); },
    () => { objects.push({geometry: 'box', position: [Math.random()*5-2.5, 0.5, Math.random()*5-2.5], scale: [1.5, 0.4, 1.5], color: '#38BDF8', metallic: 0.6, roughness: 0.3}); objects.push({geometry: 'cylinder', position: [0, 2, Math.random()*5-2.5], scale: [0.6, 1.5, 0.6], color: '#1E40AF', roughness: 0.7}); },
    () => { objects.push({geometry: 'torus', position: [Math.random()*3-1.5, Math.random()*3+5, Math.random()*3-1.5], scale: [1.5, 1.5, 1.5], color: '#F472B6', metallic: 0.5, roughness: 0.35}); objects.push({geometry: 'box', position: [0, 0.5, Math.random()*5-2.5], scale: [2, 0.3, 2], color: '#0EA5E9', roughness: 0.85}); },
    () => { objects.push({geometry: 'cone', position: [Math.random()*5-2.5, Math.random()*3+5, Math.random()*5-2.5], scale: [1.5, 1.5, 1.5], color: '#F59E0B', roughness: 0.7}); objects.push({geometry: 'sphere', position: [Math.random()*3-1.5, Math.random()*3+8, Math.random()*3-1.5], scale: [0.6, 0.6, 0.6], color: '#22D3EE', metallic: 0.3, roughness: 0.2}); },
    () => { objects.push({geometry: 'cylinder', position: [Math.random()*5-2.5, 2, Math.random()*5-2.5], scale: [0.8, 2.5, 0.8], color: '#A855F7', roughness: 0.75}); objects.push({geometry: 'box', position: [0, 4.5, Math.random()*5-2.5], scale: [1.2, 0.4, 1.2], color: '#6B7280', roughness: 0.8}); }
  ];
  const variant = variantTypes[Math.floor(Math.random() * variantTypes.length)];
  if (variant) variant();
  if (variantIndex % 3 === 0) {
    objects.push({geometry: 'cone', position: [0, 8, 0], scale: [1.5, 1.5, 1.5], color: '#FCD34D', animation: 'float', rotation: [0, 0, 30]});
  }
  return {
    cameraDistance: template.cameraDistance + Math.floor(Math.random() * 4),
    background: template.background || '#' + Math.floor(Math.random() * 0xFFFFFF).toString(16).padStart(6, '0').toUpperCase(),
    fog: template.fog || template.background,
    ambient: template.ambient || 0.4 + Math.random() * 0.3,
    build: () => objects
  };
}
function generateTemplates(count) {
  const templates = [];
  for (let i = 0; i < count; i++) {
    const category = SCENE_CATEGORIES[Math.floor(Math.random() * SCENE_CATEGORIES.length)];
    const baseTemplate = generateBasicTemplate(category.name, i);
    const variantTemplate = generateVariant(baseTemplate, i);
    templates.push(variantTemplate);
    if ((i + 1) % 100 === 0) console.log('已生成 ' + (i + 1) + '/' + count + ' 个模板');
  }
  console.log('✅ 总共生成 ' + templates.length + ' 个场景模板');
  return templates;
}
function exportTemplates(templates, outputPath) {
  const exportContent = '/*\n * 场景模板导出文件\n * 生成时间：' + new Date().toISOString() + '\n * 模板数量：' + templates.length + '\n */\n\nexport const exportedTemplates = [\n' + templates.map((t, i) => '  ' + JSON.stringify(t, null, 2) + (i < templates.length - 1 ? ',' : '')).join('\n') + '\n];\n\nexport function getTemplate(name) {\n  return exportedTemplates[name];\n}\n\nexport function getAllTemplates() {\n  return exportedTemplates;\n}\n';
  fs.writeFileSync(outputPath, exportContent);
  console.log('✅ 模板已导出到：' + outputPath);
}
function batchExportTemplates(templates, prefix) {
  const batchSize = 50;
  for (let i = 0; i < templates.length; i += batchSize) {
    const batch = templates.slice(i, i + batchSize);
    const fileName = prefix + '_' + Math.floor(i / batchSize).toString().padStart(2, '0') + '.ts';
    exportTemplates(batch, fileName);
    console.log('已导出批次 ' + (Math.floor(i / batchSize) + 1) + ': ' + batch.length + ' 个模板');
  }
}
const count = process.argv[2] ? parseInt(process.argv[2]) : 1000;
const templates = generateTemplates(count);
const outputDir = path.join(__dirname, 'generated');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}
exportTemplates(templates, outputDir + '/1000_templates_export.ts');
batchExportTemplates(templates, outputDir + '/batch');
console.log('✅ 所有模板生成完成！');
