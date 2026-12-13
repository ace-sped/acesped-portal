import { prisma } from '@/lib/prisma';
export { asStringList } from '@/lib/laboratories-shared';

export type LaboratorySeed = {
  name: string;
  slug: string;
  description: string;
  icon: string;
  color: string;
  image: string;
  equipment: string[];
  researchAreas: string[];
  capacity: string;
  location: string;
  displayOrder: number;
};

export const DEFAULT_LABORATORIES: LaboratorySeed[] = [
  {
    name: 'Power Systems Laboratory',
    slug: 'power-systems-laboratory',
    description:
      'State-of-the-art facility for research and development in electric power generation, transmission, and distribution systems.',
    icon: 'Zap',
    color: 'from-green-500 to-emerald-500',
    image: '/images/lab.jpg',
    equipment: [
      'Power system simulators',
      'High-voltage testing equipment',
      'Protection relay test sets',
      'Power quality analyzers',
      'Transformer testing equipment',
      'Switchgear and circuit breakers',
    ],
    researchAreas: [
      'Power system stability and control',
      'Fault analysis and protection',
      'Grid integration of renewable energy',
      'Smart grid technologies',
      'Power quality improvement',
    ],
    capacity: '20 students',
    location: 'Building A, Floor 2',
    displayOrder: 0,
  },
  {
    name: 'Renewable Energy Laboratory',
    slug: 'renewable-energy-laboratory',
    description:
      'Comprehensive facility for research in solar, wind, hydro, and waste-to-energy conversion technologies.',
    icon: 'Sun',
    color: 'from-blue-500 to-cyan-500',
    image: '/images/lab.jpg',
    equipment: [
      'Solar panel test benches',
      'Wind turbine simulators',
      'Battery storage systems',
      'Inverter testing equipment',
      'Energy monitoring systems',
      'Biomass conversion units',
    ],
    researchAreas: [
      'Solar photovoltaic systems',
      'Wind energy conversion',
      'Hydroelectric power',
      'Waste-to-energy processes',
      'Energy storage solutions',
    ],
    capacity: '25 students',
    location: 'Building B, Floor 1',
    displayOrder: 1,
  },
  {
    name: 'Energy Materials Laboratory',
    slug: 'energy-materials-laboratory',
    description:
      'Advanced materials research facility focusing on energy conversion, storage, and sustainable applications.',
    icon: 'Battery',
    color: 'from-purple-500 to-pink-500',
    image: '/images/lab.jpg',
    equipment: [
      'Electrochemical workstations',
      'Material characterization tools',
      'Battery testing systems',
      'X-ray diffractometer',
      'Scanning electron microscope',
      'Thermal analysis equipment',
    ],
    researchAreas: [
      'Battery materials development',
      'Supercapacitor materials',
      'Fuel cell technologies',
      'Nanomaterials for energy',
      'Sustainable material synthesis',
    ],
    capacity: '15 students',
    location: 'Building C, Floor 3',
    displayOrder: 2,
  },
  {
    name: 'Energy Assessment & Forecasting Lab',
    slug: 'energy-assessment-forecasting-lab',
    description:
      'Data-driven facility for energy resource assessment, consumption analysis, and forecasting.',
    icon: 'Gauge',
    color: 'from-orange-500 to-red-500',
    image: '/images/lab.jpg',
    equipment: [
      'Energy monitoring systems',
      'Data acquisition systems',
      'High-performance computing clusters',
      'Statistical analysis software',
      'GIS mapping tools',
      'Weather monitoring stations',
    ],
    researchAreas: [
      'Energy demand forecasting',
      'Resource assessment',
      'Energy consumption patterns',
      'Climate impact analysis',
      'Energy policy modeling',
    ],
    capacity: '30 students',
    location: 'Building A, Floor 3',
    displayOrder: 3,
  },
  {
    name: 'Smart Grid & Control Laboratory',
    slug: 'smart-grid-control-laboratory',
    description:
      'Cutting-edge facility for smart grid technologies, automation, and intelligent energy management systems.',
    icon: 'Cpu',
    color: 'from-indigo-500 to-blue-500',
    image: '/images/lab.jpg',
    equipment: [
      'Smart grid simulators',
      'SCADA systems',
      'IoT sensors and devices',
      'Communication protocols testbeds',
      'Microgrid controllers',
      'Energy management systems',
    ],
    researchAreas: [
      'Smart grid architecture',
      'Demand response systems',
      'Grid automation',
      'Distributed energy resources',
      'Cybersecurity for power systems',
    ],
    capacity: '20 students',
    location: 'Building B, Floor 2',
    displayOrder: 4,
  },
  {
    name: 'Power Electronics Laboratory',
    slug: 'power-electronics-laboratory',
    description:
      'Specialized facility for power electronics design, testing, and development of conversion systems.',
    icon: 'Settings',
    color: 'from-teal-500 to-green-500',
    image: '/images/lab.jpg',
    equipment: [
      'Power electronics test benches',
      'Oscilloscopes and analyzers',
      'Function generators',
      'Load banks',
      'Power supplies',
      'Prototyping equipment',
    ],
    researchAreas: [
      'Power converters design',
      'Motor drives',
      'Inverter technologies',
      'Power factor correction',
      'EMI/EMC analysis',
    ],
    capacity: '18 students',
    location: 'Building C, Floor 2',
    displayOrder: 5,
  },
];

export async function ensureLaboratories() {
  const existing = await prisma.laboratory.findMany({
    select: { slug: true },
  });
  const existingSlugs = new Set(existing.map((lab) => lab.slug));
  const missing = DEFAULT_LABORATORIES.filter((seed) => !existingSlugs.has(seed.slug));

  if (missing.length) {
    await prisma.laboratory.createMany({
      data: missing.map((seed) => ({
        name: seed.name,
        slug: seed.slug,
        description: seed.description,
        icon: seed.icon,
        color: seed.color,
        image: seed.image,
        equipment: seed.equipment,
        researchAreas: seed.researchAreas,
        capacity: seed.capacity,
        location: seed.location,
        displayOrder: seed.displayOrder,
        isActive: true,
      })),
      skipDuplicates: true,
    });
  }

  return prisma.laboratory.findMany({
    orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
  });
}
