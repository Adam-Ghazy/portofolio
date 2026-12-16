export interface ProjectItem {
  id: number;
  title: string;
  description: string;
  year?: string;
  role?: string;
  tags?: string;
  link?: string;
  image_url?: string;
  media?: { url: string; media_type?: string }[];
}

export const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: 1,
    title: 'FoodLAB - Campus Food Ordering Platform',
    role: 'Mobile App Developer (Flutter)',
    year: '2023 - 2025',
    tags: 'Flutter, Dart, Provider, REST API, Push Notifications',
    description:
      'A production campus food ordering platform built to eliminate physical canteen queues and streamline vendor order management at PENS.',
  },
  {
    id: 2,
    title: 'Real-Time Queue Management System',
    role: 'Mobile App Developer (Flutter)',
    year: '2024',
    tags: 'Flutter, Dart, REST API, WebSocket, Real-Time Sync',
    description:
      'A real-time public service queue management mobile application deployed at the Gebang Putih Urban Village Office, Surabaya.',
  },
];
