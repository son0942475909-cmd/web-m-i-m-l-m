import { MY_LAM_FAQS } from '../data/myLamFacts.ts';

// Use the same answers visitors can read on the page, including the current sales status.
export function projectSchema(origin: string, showFaq = true) {
  const place = {
    '@type': 'Place',
    name: 'Vinhomes Mỹ Lâm — Khu đô thị nghỉ dưỡng Mỹ Lâm – Tuyên Quang',
    description: 'Khu đô thị nghỉ dưỡng khoáng nóng quy mô 540,25 ha tại phường Mỹ Lâm và xã Nhữ Khê, tỉnh Tuyên Quang, phát triển quanh mạch khoáng nóng tự nhiên 63–65°C cùng tổ hợp Vinpearl Resort Tuyên Quang, VinWonders và sân golf 18 hố.',
    image: origin + '/og-cover.jpg',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Phường Mỹ Lâm & Xã Nhữ Khê, giáp Quốc lộ 37',
      addressLocality: 'Tuyên Quang',
      addressRegion: 'Tuyên Quang',
      addressCountry: 'VN',
    },
    amenityFeature: [
      'Nguồn khoáng nóng tự nhiên 63–65°C',
      'Vinpearl Resort Tuyên Quang (235 phòng)',
      'Công viên giải trí VinWonders Tuyên Quang',
      'Phố thương mại J-Town',
      'Khu tắm khoáng Vinpearl Seiko Onsen (56 bể)',
      'Khu dưỡng lão Vin New Horizon',
      'Sân golf 18 hố (~109 ha)',
    ].map((name) => ({ '@type': 'LocationFeatureSpecification', name, value: true })),
  };
  const faq = {
    '@type': 'FAQPage',
    mainEntity: MY_LAM_FAQS.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
  // This value is embedded in an HTML script element as well as assigned via textContent.
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': showFaq ? [place, faq] : [place],
  }).replaceAll('<', '\\u003c');
}
