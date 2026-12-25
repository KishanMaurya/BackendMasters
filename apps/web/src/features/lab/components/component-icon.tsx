import {
  Cloud,
  Cog,
  Database,
  FolderArchive,
  Laptop,
  ListOrdered,
  MemoryStick,
  Rabbit,
  Search,
  Server,
  ShieldCheck,
  Split,
  type LucideIcon,
} from 'lucide-react';
import type { ComponentKind } from '../catalog';

export const COMPONENT_ICONS: Record<ComponentKind, LucideIcon> = {
  client: Laptop,
  cdn: Cloud,
  'load-balancer': Split,
  gateway: ShieldCheck,
  service: Server,
  cache: MemoryStick,
  database: Database,
  search: Search,
  kafka: ListOrdered,
  rabbitmq: Rabbit,
  worker: Cog,
  storage: FolderArchive,
};
