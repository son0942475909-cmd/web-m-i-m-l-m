import type { SubdivisionId } from '../../../types/realEstate';
import { MY_LAM_PHOTOS } from '../../../data/myLamPhotos';
import { PROJECT_IMAGES } from '../../../data/projectData';
import { KUULA_SCENES, type StopId } from './itinerary';

export interface SubdivisionInteractiveMeta {
  id: SubdivisionId;
  stopId: StopId;
  sceneId: (typeof KUULA_SCENES)[keyof typeof KUULA_SCENES];
  tourLabel: string;
  pinPosition: { top: string; left: string };
  contourPath: string;
  productTypes: string[];
  gallery: { src: string; caption: string; isIllustrative?: boolean }[];
}

export const SUBDIVISION_INTERACTIVE_MAP: Record<SubdivisionId, SubdivisionInteractiveMeta> = {
  A: {
    id: 'A',
    stopId: 'vinpearl',
    sceneId: KUULA_SCENES.hills,
    tourLabel: 'Flycam 360° · Hồ cảnh quan & Toàn khu',
    pinPosition: { top: '42%', left: '21%' },
    contourPath: 'M 70 155 Q 150 110 245 145 T 310 245 Q 245 295 145 270 T 70 155 Z',
    productTypes: ['Biệt thự đơn lập ven hồ', 'Biệt thự song lập cảnh quan'],
    gallery: [
      { src: PROJECT_IMAGES.lakeVilla, caption: 'Phối cảnh biệt thự ven hồ (minh họa)', isIllustrative: true },
      { src: MY_LAM_PHOTOS.vinpearl.src, caption: 'Vinpearl Resort Tuyên Quang' },
      { src: MY_LAM_PHOTOS.overview.src, caption: 'Góc nhìn mặt nước toàn khu', isIllustrative: true },
    ],
  },
  B: {
    id: 'B',
    stopId: 'seiko-onsen',
    sceneId: KUULA_SCENES.vinwonders,
    tourLabel: 'Flycam 360° · Rừng & Tổ hợp Seiko Onsen',
    pinPosition: { top: '60%', left: '39%' },
    contourPath: 'M 235 280 Q 335 235 425 275 T 455 375 Q 350 420 265 370 T 235 280 Z',
    productTypes: ['Biệt thự rừng sinh thái', 'Biệt thự khoáng nóng Onsen'],
    gallery: [
      { src: PROJECT_IMAGES.forestOnsen, caption: 'Phối cảnh biệt thự rừng Onsen (minh họa)', isIllustrative: true },
      { src: MY_LAM_PHOTOS.seikoOnsen.src, caption: 'Tổ hợp Vinpearl Seiko Onsen' },
      { src: MY_LAM_PHOTOS.stonePool.src, caption: 'Bể khoáng nóng ngoài trời' },
    ],
  },
  C: {
    id: 'C',
    stopId: 'san-golf',
    sceneId: KUULA_SCENES.golf,
    tourLabel: 'Flycam 360° · Đồi cao & Sân golf 18 hố',
    pinPosition: { top: '44%', left: '66%' },
    contourPath: 'M 435 160 Q 560 110 685 170 T 720 315 Q 595 360 475 305 T 435 160 Z',
    productTypes: ['Dinh thự sân golf 18 hố', 'Biệt thự đồi tầm nhìn panorama'],
    gallery: [
      { src: PROJECT_IMAGES.golfMansion, caption: 'Phối cảnh dinh thự đồi golf (minh họa)', isIllustrative: true },
      { src: MY_LAM_PHOTOS.golf.src, caption: 'Sân golf 18 hố Vinpearl Golf (~109 ha)', isIllustrative: true },
      { src: MY_LAM_PHOTOS.park.src, caption: 'Đồi cây xanh & công viên trung tâm', isIllustrative: true },
    ],
  },
  D: {
    id: 'D',
    stopId: 'j-town',
    sceneId: KUULA_SCENES.jTown,
    tourLabel: 'Flycam 360° · Cửa ngõ QL37 & Phố J-Town',
    pinPosition: { top: '76%', left: '63%' },
    contourPath: 'M 380 375 Q 505 345 630 370 Q 675 425 600 465 Q 465 480 385 445 Z',
    productTypes: ['Liền kề thương mại QL37', 'Nhà phố dịch vụ du lịch'],
    gallery: [
      { src: PROJECT_IMAGES.resortAerial, caption: 'Phối cảnh cửa ngõ thương mại (minh họa)', isIllustrative: true },
      { src: MY_LAM_PHOTOS.jTown.src, caption: 'Phố thương mại J-Town' },
      { src: MY_LAM_PHOTOS.approachRoad.src, caption: 'Trục đường kết nối lối vào QL37' },
    ],
  },
};
