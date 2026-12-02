// Recorridos base de líneas representativas de CABA y AMBA (Ida y Vuelta)
// Cada línea incluye trazas geográficas reales (coordenadas [lat, lng]) y paradas nombradas.
// Cuando se conectan credenciales de API Transporte GCBA, las posiciones en tiempo real
// se cruzan con estas rutas y también se admiten líneas adicionales reportadas por el feed.

export const BUS_LINES = [
  {
    id: '152',
    number: '152',
    name: 'La Boca ↔ Olivos',
    corridor: 'Av. Montes de Oca · Alem · Santa Fe · Cabildo · Maipú',
    jurisdiction: 'AMBA / CABA',
    ramal: 'Ramal A (x Santa Fe y Cabildo)',
    ida: {
      label: 'Hacia Olivos',
      destination: 'Olivos (Vicente López)',
      color: '#16a34a',
      path: [
        [-34.6345, -58.3632],
        [-34.6288, -58.3705],
        [-34.6212, -58.3742],
        [-34.6118, -58.3712],
        [-34.6032, -58.3704],
        [-34.5968, -58.3745],
        [-34.5948, -58.3822],
        [-34.5956, -58.3935],
        [-34.5942, -58.4028],
        [-34.5882, -58.4112],
        [-34.5818, -58.4211],
        [-34.5762, -58.4275],
        [-34.5715, -58.4352],
        [-34.5654, -58.4448],
        [-34.5618, -58.4562],
        [-34.5562, -58.4628],
        [-34.5495, -58.4694],
        [-34.5420, -58.4765],
        [-34.5332, -58.4810],
        [-34.5218, -58.4852],
        [-34.5105, -58.4885]
      ],
      stops: [
        { id: '152-i-1', name: 'Av. Almirante Brown y Brandsen (La Boca)', lat: -34.6345, lng: -58.3632 },
        { id: '152-i-2', name: 'Av. Paseo Colón y Av. San Juan', lat: -34.6212, lng: -58.3742 },
        { id: '152-i-3', name: 'Av. Leandro N. Alem y Av. Corrientes', lat: -34.6032, lng: -58.3704 },
        { id: '152-i-4', name: 'Plaza San Martín (Retiro)', lat: -34.5948, lng: -58.3822 },
        { id: '152-i-5', name: 'Av. Santa Fe y Av. Callao', lat: -34.5956, lng: -58.3935 },
        { id: '152-i-6', name: 'Av. Santa Fe y Av. Pueyrredón', lat: -34.5942, lng: -58.4028 },
        { id: '152-i-7', name: 'Alto Palermo (Santa Fe y Coronel Díaz)', lat: -34.5882, lng: -58.4112 },
        { id: '152-i-8', name: 'Plaza Italia (Palermo)', lat: -34.5818, lng: -58.4211 },
        { id: '152-i-9', name: 'Puente Pacífico (Santa Fe y Juan B. Justo)', lat: -34.5762, lng: -58.4275 },
        { id: '152-i-10', name: 'Av. Cabildo y Av. Federico Lacroze', lat: -34.5715, lng: -58.4352 },
        { id: '152-i-11', name: 'Av. Cabildo y Juramento (Belgrano)', lat: -34.5618, lng: -58.4562 },
        { id: '152-i-12', name: 'Av. Cabildo y Av. Congreso', lat: -34.5562, lng: -58.4628 },
        { id: '152-i-13', name: 'Puente Saavedra (Cabildo y Gral. Paz)', lat: -34.5420, lng: -58.4765 },
        { id: '152-i-14', name: 'Av. Maipú y Gral. Roca (Vicente López)', lat: -34.5218, lng: -58.4852 },
        { id: '152-i-15', name: 'Av. Maipú y Villate (Olivos)', lat: -34.5105, lng: -58.4885 }
      ]
    },
    vuelta: {
      label: 'Hacia La Boca',
      destination: 'La Boca (CABA)',
      color: '#dc2626',
      path: [
        [-34.5108, -58.4892],
        [-34.5222, -58.4860],
        [-34.5338, -58.4818],
        [-34.5426, -58.4773],
        [-34.5501, -58.4702],
        [-34.5568, -58.4636],
        [-34.5624, -58.4570],
        [-34.5661, -58.4456],
        [-34.5722, -58.4360],
        [-34.5769, -58.4283],
        [-34.5825, -58.4219],
        [-34.5889, -58.4120],
        [-34.5949, -58.4036],
        [-34.5963, -58.3942],
        [-34.5955, -58.3830],
        [-34.5975, -58.3753],
        [-34.6038, -58.3712],
        [-34.6124, -58.3720],
        [-34.6218, -58.3750],
        [-34.6295, -58.3713],
        [-34.6350, -58.3638]
      ],
      stops: [
        { id: '152-v-1', name: 'Av. Maipú y Villate (Olivos)', lat: -34.5108, lng: -58.4892 },
        { id: '152-v-2', name: 'Av. Maipú y Gral. Roca (Vicente López)', lat: -34.5222, lng: -58.4860 },
        { id: '152-v-3', name: 'Puente Saavedra (sentido Centro)', lat: -34.5426, lng: -58.4773 },
        { id: '152-v-4', name: 'Av. Cabildo y Av. Congreso (vereda impar)', lat: -34.5568, lng: -58.4636 },
        { id: '152-v-5', name: 'Av. Cabildo y Juramento (sentido Centro)', lat: -34.5624, lng: -58.4570 },
        { id: '152-v-6', name: 'Puente Pacífico (sentido Centro)', lat: -34.5769, lng: -58.4283 },
        { id: '152-v-7', name: 'Plaza Italia (vereda sur)', lat: -34.5825, lng: -58.4219 },
        { id: '152-v-8', name: 'Alto Palermo (sentido Centro)', lat: -34.5889, lng: -58.4120 },
        { id: '152-v-9', name: 'Av. Santa Fe y Av. Pueyrredón (sentido Centro)', lat: -34.5949, lng: -58.4036 },
        { id: '152-v-10', name: 'Av. Santa Fe y Av. Callao (sentido Centro)', lat: -34.5963, lng: -58.3942 },
        { id: '152-v-11', name: 'Av. Leandro N. Alem y Av. Corrientes (sur)', lat: -34.6038, lng: -58.3712 },
        { id: '152-v-12', name: 'Av. Paseo Colón y Av. San Juan (sur)', lat: -34.6218, lng: -58.3750 },
        { id: '152-v-13', name: 'Av. Almirante Brown y Brandsen (La Boca)', lat: -34.6350, lng: -58.3638 }
      ]
    }
  },
  {
    id: '60',
    number: '60',
    name: 'Constitución ↔ San Isidro',
    corridor: 'Entre Ríos · Callao · Las Heras · Cabildo · Maipú',
    jurisdiction: 'AMBA / CABA',
    ramal: 'Ramal Bajo (x Maipú)',
    ida: {
      label: 'Hacia San Isidro',
      destination: 'San Isidro (Zona Norte)',
      color: '#16a34a',
      path: [
        [-34.6278, -58.3816],
        [-34.6215, -58.3915],
        [-34.6095, -58.3922],
        [-34.6038, -58.3924],
        [-34.5955, -58.3932],
        [-34.5885, -58.3942],
        [-34.5842, -58.4018],
        [-34.5802, -58.4125],
        [-34.5768, -58.4222],
        [-34.5685, -58.4420],
        [-34.5618, -58.4562],
        [-34.5495, -58.4694],
        [-34.5418, -58.4765],
        [-34.5210, -58.4855],
        [-34.4990, -58.4962],
        [-34.4720, -58.5125]
      ],
      stops: [
        { id: '60-i-1', name: 'Estación Constitución', lat: -34.6278, lng: -58.3816 },
        { id: '60-i-2', name: 'Av. Entre Ríos y Av. Independencia', lat: -34.6215, lng: -58.3915 },
        { id: '60-i-3', name: 'Congreso (Entre Ríos y Rivadavia)', lat: -34.6095, lng: -58.3922 },
        { id: '60-i-4', name: 'Av. Callao y Av. Corrientes', lat: -34.6038, lng: -58.3924 },
        { id: '60-i-5', name: 'Av. Callao y Av. Santa Fe', lat: -34.5955, lng: -58.3932 },
        { id: '60-i-6', name: 'Av. Las Heras y Av. Pueyrredón', lat: -34.5842, lng: -58.4018 },
        { id: '60-i-7', name: 'Parque Las Heras (Las Heras y Cnel. Díaz)', lat: -34.5802, lng: -58.4125 },
        { id: '60-i-8', name: 'Plaza Italia (Palermo)', lat: -34.5768, lng: -58.4222 },
        { id: '60-i-9', name: 'Av. Cabildo y Juramento (Belgrano)', lat: -34.5618, lng: -58.4562 },
        { id: '60-i-10', name: 'Puente Saavedra', lat: -34.5418, lng: -58.4765 },
        { id: '60-i-11', name: 'Av. Maipú y Gral. Roca (Vicente López)', lat: -34.5210, lng: -58.4855 },
        { id: '60-i-12', name: 'Av. Santa Fe y Alvear (Martínez)', lat: -34.4990, lng: -58.4962 },
        { id: '60-i-13', name: 'Estación San Isidro (Centenario)', lat: -34.4720, lng: -58.5125 }
      ]
    },
    vuelta: {
      label: 'Hacia Constitución',
      destination: 'Estación Constitución (CABA)',
      color: '#dc2626',
      path: [
        [-34.4725, -58.5133],
        [-34.4995, -58.4970],
        [-34.5216, -58.4863],
        [-34.5424, -58.4773],
        [-34.5502, -58.4702],
        [-34.5625, -58.4570],
        [-34.5692, -58.4428],
        [-34.5775, -58.4230],
        [-34.5810, -58.4132],
        [-34.5850, -58.4026],
        [-34.5892, -58.3950],
        [-34.5962, -58.3940],
        [-34.6044, -58.3932],
        [-34.6102, -58.3930],
        [-34.6222, -58.3922],
        [-34.6284, -58.3824]
      ],
      stops: [
        { id: '60-v-1', name: 'Estación San Isidro (sentido CABA)', lat: -34.4725, lng: -58.5133 },
        { id: '60-v-2', name: 'Av. Santa Fe y Alvear (Martínez - sur)', lat: -34.4995, lng: -58.4970 },
        { id: '60-v-3', name: 'Puente Saavedra (sentido CABA)', lat: -34.5424, lng: -58.4773 },
        { id: '60-v-4', name: 'Av. Cabildo y Juramento (sur)', lat: -34.5625, lng: -58.4570 },
        { id: '60-v-5', name: 'Plaza Italia (sentido Centro)', lat: -34.5775, lng: -58.4230 },
        { id: '60-v-6', name: 'Av. Las Heras y Av. Pueyrredón (sur)', lat: -34.5850, lng: -58.4026 },
        { id: '60-v-7', name: 'Av. Callao y Av. Santa Fe (sur)', lat: -34.5962, lng: -58.3940 },
        { id: '60-v-8', name: 'Congreso (Entre Ríos y Rivadavia - sur)', lat: -34.6102, lng: -58.3930 },
        { id: '60-v-9', name: 'Estación Constitución', lat: -34.6284, lng: -58.3824 }
      ]
    }
  },
  {
    id: '39',
    number: '39',
    name: 'Barracas ↔ Chacarita',
    corridor: 'Montes de Oca · 9 de Julio · Santa Fe · Palermo · Lacroze',
    jurisdiction: 'CABA',
    ramal: 'Ramal 1 (x Santa Fe y Dorrego)',
    ida: {
      label: 'Hacia Chacarita',
      destination: 'Estación Federico Lacroze (Chacarita)',
      color: '#16a34a',
      path: [
        [-34.6442, -58.3745],
        [-34.6335, -58.3765],
        [-34.6275, -58.3812],
        [-34.6152, -58.3815],
        [-34.6037, -58.3816],
        [-34.5958, -58.3818],
        [-34.5955, -58.3935],
        [-34.5940, -58.4030],
        [-34.5882, -58.4112],
        [-34.5835, -58.4215],
        [-34.5842, -58.4315],
        [-34.5852, -58.4425],
        [-34.5872, -58.4552]
      ],
      stops: [
        { id: '39-i-1', name: 'Av. Montes de Oca y Suárez (Barracas)', lat: -34.6442, lng: -58.3745 },
        { id: '39-i-2', name: 'Estación Constitución', lat: -34.6275, lng: -58.3812 },
        { id: '39-i-3', name: 'Metrobus 9 de Julio e Independencia', lat: -34.6152, lng: -58.3815 },
        { id: '39-i-4', name: 'Obelisco (9 de Julio y Corrientes)', lat: -34.6037, lng: -58.3816 },
        { id: '39-i-5', name: 'Av. Santa Fe y Av. Callao', lat: -34.5955, lng: -58.3935 },
        { id: '39-i-6', name: 'Alto Palermo', lat: -34.5882, lng: -58.4112 },
        { id: '39-i-7', name: 'Plaza Serrano / Palermo Soho (Honduras)', lat: -34.5842, lng: -58.4315 },
        { id: '39-i-8', name: 'Av. Dorrego y Av. Córdoba', lat: -34.5852, lng: -58.4425 },
        { id: '39-i-9', name: 'Estación Federico Lacroze (Chacarita)', lat: -34.5872, lng: -58.4552 }
      ]
    },
    vuelta: {
      label: 'Hacia Barracas',
      destination: 'Barracas (CABA)',
      color: '#dc2626',
      path: [
        [-34.5879, -58.4556],
        [-34.5860, -58.4430],
        [-34.5850, -58.4322],
        [-34.5842, -58.4222],
        [-34.5890, -58.4120],
        [-34.5948, -58.4038],
        [-34.5963, -58.3942],
        [-34.5965, -58.3826],
        [-34.6042, -58.3824],
        [-34.6158, -58.3823],
        [-34.6282, -58.3820],
        [-34.6342, -58.3773],
        [-34.6448, -58.3752]
      ],
      stops: [
        { id: '39-v-1', name: 'Estación Federico Lacroze (sentido Centro)', lat: -34.5879, lng: -58.4556 },
        { id: '39-v-2', name: 'Av. Dorrego y Av. Córdoba (sur)', lat: -34.5860, lng: -58.4430 },
        { id: '39-v-3', name: 'Alto Palermo (sentido Centro)', lat: -34.5890, lng: -58.4120 },
        { id: '39-v-4', name: 'Av. Santa Fe y Av. Callao (sur)', lat: -34.5963, lng: -58.3942 },
        { id: '39-v-5', name: 'Obelisco (Metrobus 9 de Julio sur)', lat: -34.6042, lng: -58.3824 },
        { id: '39-v-6', name: 'Constitución (sur)', lat: -34.6282, lng: -58.3820 },
        { id: '39-v-7', name: 'Av. Montes de Oca y Suárez (Barracas)', lat: -34.6448, lng: -58.3752 }
      ]
    }
  },
  {
    id: '132',
    number: '132',
    name: 'Retiro ↔ Flores',
    corridor: 'Retiro · Av. Córdoba · Av. Rivadavia · Once · Caballito',
    jurisdiction: 'CABA',
    ramal: 'Único (x Av. Rivadavia)',
    ida: {
      label: 'Hacia Flores',
      destination: 'Plaza Flores (CABA)',
      color: '#16a34a',
      path: [
        [-34.5912, -58.3742],
        [-34.5985, -58.3785],
        [-34.6038, -58.3818],
        [-34.6088, -58.3922],
        [-34.6098, -58.4065],
        [-34.6115, -58.4205],
        [-34.6182, -58.4368],
        [-34.6238, -58.4505],
        [-34.6288, -58.4632]
      ],
      stops: [
        { id: '132-i-1', name: 'Terminal Retiro', lat: -34.5912, lng: -58.3742 },
        { id: '132-i-2', name: 'Obelisco (Diagonal Norte y 9 de Julio)', lat: -34.6038, lng: -58.3818 },
        { id: '132-i-3', name: 'Plaza Congreso (Av. Rivadavia y Callao)', lat: -34.6088, lng: -58.3922 },
        { id: '132-i-4', name: 'Plaza Miserere (Once)', lat: -34.6098, lng: -58.4065 },
        { id: '132-i-5', name: 'Av. Rivadavia y Medrano (Almagro)', lat: -34.6115, lng: -58.4205 },
        { id: '132-i-6', name: 'Acoyte y Rivadavia (Caballito)', lat: -34.6182, lng: -58.4368 },
        { id: '132-i-7', name: 'Primera Junta (Caballito)', lat: -34.6238, lng: -58.4505 },
        { id: '132-i-8', name: 'Plaza Flores (Rivadavia y Carabobo)', lat: -34.6288, lng: -58.4632 }
      ]
    },
    vuelta: {
      label: 'Hacia Retiro',
      destination: 'Terminal Retiro (CABA)',
      color: '#dc2626',
      path: [
        [-34.6295, -58.4635],
        [-34.6245, -58.4508],
        [-34.6190, -58.4372],
        [-34.6122, -58.4208],
        [-34.6105, -58.4068],
        [-34.6095, -58.3925],
        [-34.6045, -58.3822],
        [-34.5992, -58.3792],
        [-34.5918, -58.3750]
      ],
      stops: [
        { id: '132-v-1', name: 'Plaza Flores (sentido Centro)', lat: -34.6295, lng: -58.4635 },
        { id: '132-v-2', name: 'Acoyte y Rivadavia (sentido Centro)', lat: -34.6190, lng: -58.4372 },
        { id: '132-v-3', name: 'Plaza Miserere (Once - sentido Retiro)', lat: -34.6105, lng: -58.4068 },
        { id: '132-v-4', name: 'Plaza Congreso (sentido Retiro)', lat: -34.6095, lng: -58.3925 },
        { id: '132-v-5', name: 'Obelisco (sentido Retiro)', lat: -34.6045, lng: -58.3822 },
        { id: '132-v-6', name: 'Terminal Retiro', lat: -34.5918, lng: -58.3750 }
      ]
    }
  },
  {
    id: '29',
    number: '29',
    name: 'La Boca ↔ Olivos',
    corridor: 'Paseo Colón · Av. del Libertador · Barrancas · Cabildo',
    jurisdiction: 'AMBA / CABA',
    ramal: 'Ramal A (x Libertador)',
    ida: {
      label: 'Hacia Olivos',
      destination: 'Estación Olivos',
      color: '#16a34a',
      path: [
        [-34.6362, -58.3622],
        [-34.6185, -58.3688],
        [-34.6082, -58.3698],
        [-34.5922, -58.3762],
        [-34.5835, -58.3915],
        [-34.5762, -58.4055],
        [-34.5695, -58.4192],
        [-34.5602, -58.4372],
        [-34.5558, -58.4495],
        [-34.5448, -58.4632],
        [-34.5312, -58.4742],
        [-34.5112, -58.4815]
      ],
      stops: [
        { id: '29-i-1', name: 'Caminito / La Boca', lat: -34.6362, lng: -58.3622 },
        { id: '29-i-2', name: 'Plaza de Mayo (Paseo Colón)', lat: -34.6082, lng: -58.3698 },
        { id: '29-i-3', name: 'Retiro (Av. del Libertador)', lat: -34.5922, lng: -58.3762 },
        { id: '29-i-4', name: 'Recoleta (Libertador y Pueyrredón)', lat: -34.5835, lng: -58.3915 },
        { id: '29-i-5', name: 'MALBA (Libertador y Salguero)', lat: -34.5762, lng: -58.4055 },
        { id: '29-i-6', name: 'Bosques de Palermo (Libertador y Sarmiento)', lat: -34.5695, lng: -58.4192 },
        { id: '29-i-7', name: 'Barrancas de Belgrano', lat: -34.5558, lng: -58.4495 },
        { id: '29-i-8', name: 'Estadio Monumental (Núñez)', lat: -34.5448, lng: -58.4632 },
        { id: '29-i-9', name: 'Estación Olivos (Libertador)', lat: -34.5112, lng: -58.4815 }
      ]
    },
    vuelta: {
      label: 'Hacia La Boca',
      destination: 'La Boca (CABA)',
      color: '#dc2626',
      path: [
        [-34.5118, -58.4823],
        [-34.5318, -58.4750],
        [-34.5455, -58.4640],
        [-34.5565, -58.4503],
        [-34.5609, -58.4380],
        [-34.5702, -58.4200],
        [-34.5769, -58.4063],
        [-34.5842, -58.3923],
        [-34.5929, -58.3770],
        [-34.6088, -58.3706],
        [-34.6192, -58.3696],
        [-34.6368, -58.3630]
      ],
      stops: [
        { id: '29-v-1', name: 'Estación Olivos (sentido CABA)', lat: -34.5118, lng: -58.4823 },
        { id: '29-v-2', name: 'Barrancas de Belgrano (sur)', lat: -34.5565, lng: -58.4503 },
        { id: '29-v-3', name: 'Bosques de Palermo (sur)', lat: -34.5702, lng: -58.4200 },
        { id: '29-v-4', name: 'Recoleta (Libertador y Pueyrredón - sur)', lat: -34.5842, lng: -58.3923 },
        { id: '29-v-5', name: 'Plaza de Mayo (sur)', lat: -34.6088, lng: -58.3706 },
        { id: '29-v-6', name: 'Caminito / La Boca', lat: -34.6368, lng: -58.3630 }
      ]
    }
  },
  {
    id: '160',
    number: '160',
    name: 'Ciudad Univ. ↔ Lanús',
    corridor: 'Ciudad Univ. · Scalabrini Ortiz · Boedo · Pompeya · Lanús',
    jurisdiction: 'AMBA / CABA',
    ramal: 'Ramal A (x Boedo y Puente Alsina)',
    ida: {
      label: 'Hacia Lanús',
      destination: 'Estación Lanús (Zona Sur)',
      color: '#16a34a',
      path: [
        [-34.5425, -58.4440],
        [-34.5628, -58.4275],
        [-34.5795, -58.4215],
        [-34.5935, -58.4252],
        [-34.6052, -58.4215],
        [-34.6225, -58.4165],
        [-34.6392, -58.4158],
        [-34.6545, -58.4168],
        [-34.6820, -58.4045],
        [-34.7068, -58.3915]
      ],
      stops: [
        { id: '160-i-1', name: 'Ciudad Universitaria (Pabellón II)', lat: -34.5425, lng: -58.4440 },
        { id: '160-i-2', name: 'Plaza Italia (Palermo)', lat: -34.5795, lng: -58.4215 },
        { id: '160-i-3', name: 'Av. Scalabrini Ortiz y Av. Corrientes (Villa Crespo)', lat: -34.5935, lng: -58.4252 },
        { id: '160-i-4', name: 'Av. Medrano y Rivadavia (Almagro)', lat: -34.6052, lng: -58.4215 },
        { id: '160-i-5', name: 'Av. Boedo y Av. San Juan', lat: -34.6225, lng: -58.4165 },
        { id: '160-i-6', name: 'Nueva Pompeya (Sáenz y Roca)', lat: -34.6545, lng: -58.4168 },
        { id: '160-i-7', name: 'Estación Lanús (Av. Hipólito Yrigoyen)', lat: -34.7068, lng: -58.3915 }
      ]
    },
    vuelta: {
      label: 'Hacia Ciudad Universitaria',
      destination: 'Ciudad Universitaria (CABA)',
      color: '#dc2626',
      path: [
        [-34.7072, -58.3923],
        [-34.6826, -58.4053],
        [-34.6552, -58.4176],
        [-34.6398, -58.4166],
        [-34.6232, -58.4173],
        [-34.6058, -58.4223],
        [-34.5942, -58.4260],
        [-34.5802, -58.4223],
        [-34.5635, -58.4283],
        [-34.5432, -58.4448]
      ],
      stops: [
        { id: '160-v-1', name: 'Estación Lanús (sentido CABA)', lat: -34.7072, lng: -58.3923 },
        { id: '160-v-2', name: 'Nueva Pompeya (norte)', lat: -34.6552, lng: -58.4176 },
        { id: '160-v-3', name: 'Av. Boedo y Av. San Juan (norte)', lat: -34.6232, lng: -58.4173 },
        { id: '160-v-4', name: 'Av. Scalabrini Ortiz y Corrientes (norte)', lat: -34.5942, lng: -58.4260 },
        { id: '160-v-5', name: 'Plaza Italia (norte)', lat: -34.5802, lng: -58.4223 },
        { id: '160-v-6', name: 'Ciudad Universitaria', lat: -34.5432, lng: -58.4448 }
      ]
    }
  },
  {
    id: '12',
    number: '12',
    name: 'Barracas ↔ Palermo',
    corridor: 'Entre Ríos · Callao · Av. Santa Fe · Plaza Falucho',
    jurisdiction: 'CABA',
    ramal: 'Único',
    ida: {
      label: 'Hacia Palermo',
      destination: 'Plaza Falucho (Palermo)',
      color: '#16a34a',
      path: [
        [-34.6428, -58.3782],
        [-34.6275, -58.3818],
        [-34.6182, -58.3918],
        [-34.6088, -58.3922],
        [-34.5956, -58.3935],
        [-34.5882, -58.4112],
        [-34.5818, -58.4211],
        [-34.5735, -58.4315]
      ],
      stops: [
        { id: '12-i-1', name: 'Barracas (Montes de Oca y Olavarría)', lat: -34.6428, lng: -58.3782 },
        { id: '12-i-2', name: 'Constitución', lat: -34.6275, lng: -58.3818 },
        { id: '12-i-3', name: 'Congreso (Callao y Rivadavia)', lat: -34.6088, lng: -58.3922 },
        { id: '12-i-4', name: 'Av. Santa Fe y Callao', lat: -34.5956, lng: -58.3935 },
        { id: '12-i-5', name: 'Alto Palermo', lat: -34.5882, lng: -58.4112 },
        { id: '12-i-6', name: 'Plaza Italia', lat: -34.5818, lng: -58.4211 },
        { id: '12-i-7', name: 'Plaza Falucho (Palermo)', lat: -34.5735, lng: -58.4315 }
      ]
    },
    vuelta: {
      label: 'Hacia Barracas',
      destination: 'Barracas (CABA)',
      color: '#dc2626',
      path: [
        [-34.5742, -58.4322],
        [-34.5825, -58.4218],
        [-34.5889, -58.4120],
        [-34.5963, -58.3942],
        [-34.6095, -58.3930],
        [-34.6188, -58.3926],
        [-34.6282, -58.3825],
        [-34.6434, -58.3790]
      ],
      stops: [
        { id: '12-v-1', name: 'Plaza Falucho (sentido Centro)', lat: -34.5742, lng: -58.4322 },
        { id: '12-v-2', name: 'Plaza Italia (sur)', lat: -34.5825, lng: -58.4218 },
        { id: '12-v-3', name: 'Av. Santa Fe y Callao (sur)', lat: -34.5963, lng: -58.3942 },
        { id: '12-v-4', name: 'Congreso (sur)', lat: -34.6095, lng: -58.3930 },
        { id: '12-v-5', name: 'Barracas', lat: -34.6434, lng: -58.3790 }
      ]
    }
  },
  {
    id: '109',
    number: '109',
    name: 'Correo Central ↔ Liniers',
    corridor: 'Av. Corrientes · Juan B. Justo · Villa del Parque · Liniers',
    jurisdiction: 'CABA / Oeste',
    ramal: 'Ramal A (x Av. Corrientes)',
    ida: {
      label: 'Hacia Liniers',
      destination: 'Estación Liniers',
      color: '#16a34a',
      path: [
        [-34.6035, -58.3698],
        [-34.6037, -58.3816],
        [-34.6042, -58.3924],
        [-34.6045, -58.4112],
        [-34.6032, -58.4315],
        [-34.6025, -58.4525],
        [-34.6085, -58.4815],
        [-34.6215, -58.5042],
        [-34.6388, -58.5262]
      ],
      stops: [
        { id: '109-i-1', name: 'Correo Central (CCK / Alem)', lat: -34.6035, lng: -58.3698 },
        { id: '109-i-2', name: 'Obelisco (Corrientes y 9 de Julio)', lat: -34.6037, lng: -58.3816 },
        { id: '109-i-3', name: 'Abasto Shopping (Corrientes y Agüero)', lat: -34.6045, lng: -58.4112 },
        { id: '109-i-4', name: 'Parque Centenario / Villa Crespo', lat: -34.6032, lng: -58.4315 },
        { id: '109-i-5', name: 'Villa del Parque', lat: -34.6085, lng: -58.4815 },
        { id: '109-i-6', name: 'Estación Liniers (Rivadavia y Gral. Paz)', lat: -34.6388, lng: -58.5262 }
      ]
    },
    vuelta: {
      label: 'Hacia Correo Central',
      destination: 'Correo Central (Microcentro)',
      color: '#dc2626',
      path: [
        [-34.6395, -58.5265],
        [-34.6222, -58.5048],
        [-34.6092, -58.4820],
        [-34.6032, -58.4530],
        [-34.6040, -58.4320],
        [-34.6052, -58.4118],
        [-34.6048, -58.3930],
        [-34.6044, -58.3822],
        [-34.6042, -58.3704]
      ],
      stops: [
        { id: '109-v-1', name: 'Estación Liniers (sentido Centro)', lat: -34.6395, lng: -58.5265 },
        { id: '109-v-2', name: 'Villa del Parque (sentido Centro)', lat: -34.6092, lng: -58.4820 },
        { id: '109-v-3', name: 'Abasto Shopping (sentido Centro)', lat: -34.6052, lng: -58.4118 },
        { id: '109-v-4', name: 'Obelisco (sentido Bajo)', lat: -34.6044, lng: -58.3822 },
        { id: '109-v-5', name: 'Correo Central', lat: -34.6042, lng: -58.3704 }
      ]
    }
  }
];

export const LOCAL_PLACES = [
  { name: 'Obelisco (Av. 9 de Julio y Corrientes)', lat: -34.6037, lng: -58.3816 },
  { name: 'Plaza Italia (Palermo)', lat: -34.5818, lng: -58.4211 },
  { name: 'Alto Palermo Shopping', lat: -34.5882, lng: -58.4112 },
  { name: 'Av. Cabildo y Juramento (Belgrano)', lat: -34.5618, lng: -58.4562 },
  { name: 'Puente Saavedra (Cabildo y Gral. Paz)', lat: -34.5420, lng: -58.4765 },
  { name: 'Olivos (Av. Maipú y Villate)', lat: -34.5105, lng: -58.4885 },
  { name: 'Vicente López (Av. Maipú y Roca)', lat: -34.5218, lng: -58.4852 },
  { name: 'San Isidro (Estación / Centenario)', lat: -34.4720, lng: -58.5125 },
  { name: 'Estación Retiro', lat: -34.5912, lng: -58.3742 },
  { name: 'Estación Constitución', lat: -34.6278, lng: -58.3816 },
  { name: 'La Boca (Caminito / Brown)', lat: -34.6345, lng: -58.3632 },
  { name: 'Plaza de Mayo (Microcentro)', lat: -34.6083, lng: -58.3712 },
  { name: 'Congreso (Av. Callao y Rivadavia)', lat: -34.6095, lng: -58.3922 },
  { name: 'Av. Santa Fe y Av. Callao (Recoleta)', lat: -34.5956, lng: -58.3935 },
  { name: 'Plaza Miserere (Once)', lat: -34.6098, lng: -58.4065 },
  { name: 'Acoyte y Rivadavia (Caballito)', lat: -34.6182, lng: -58.4368 },
  { name: 'Plaza Flores', lat: -34.6288, lng: -58.4632 },
  { name: 'Estación Federico Lacroze (Chacarita)', lat: -34.5872, lng: -58.4552 },
  { id: 'ciudad-u', name: 'Ciudad Universitaria', lat: -34.5425, lng: -58.4440 },
  { name: 'Estación Lanús', lat: -34.7068, lng: -58.3915 },
  { name: 'Estación Liniers', lat: -34.6388, lng: -58.5262 },
  { name: 'Barrancas de Belgrano', lat: -34.5558, lng: -58.4495 },
  { name: 'Abasto Shopping', lat: -34.6045, lng: -58.4112 }
];
