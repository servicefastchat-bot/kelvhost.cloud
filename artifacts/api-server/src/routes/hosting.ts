import { Router, type IRouter } from "express";
import { asc, eq } from "drizzle-orm";
import { db, hostingServicesTable } from "@workspace/db";
import { ListHostingProductsResponse, ListHostingServicesResponse } from "@workspace/api-zod";
import { getUserId, requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

type HostingProductDefinition = {
  id: string;
  name: string;
  category: "VPS" | "Python" | "Pterodactyl" | "Minecraft" | "Dedicated";
  price: number;
  currency: string;
  billing: string;
  description?: string;
  setupFee?: number;
  specs: string[];
  distributions?: string[];
  billingOptions?: Array<{ months: number; label: string; discount: number }>;
};

export const hostingProducts: HostingProductDefinition[] = [
  {
    id: "vps-kvm-eco",
    name: "VPS KVM ECO",
    category: "VPS",
    price: 3.12,
    currency: "EUR",
    billing: "par mois",
    specs: ["2 vCore Xeon E5-2690 jusqu’à 3,8 GHz", "4 Go de RAM", "30 Go de stockage", "Débit : 500 Mbits/s", "IPv4 incluse", "Localisation : France"],
  },
  {
    id: "vps-kvm-lite",
    name: "VPS KVM LITE",
    category: "VPS",
    price: 3.84,
    currency: "EUR",
    billing: "par mois",
    specs: ["4 vCore Xeon E5-2690 jusqu’à 3,8 GHz", "6 Go de RAM", "50 Go de stockage", "Débit : 500 Mbits/s", "IPv4 incluse", "Localisation : France"],
  },
  {
    id: "vps-kvm-basic",
    name: "VPS KVM BASIC",
    category: "VPS",
    price: 6,
    currency: "EUR",
    billing: "par mois",
    specs: ["6 vCore Xeon E5-2690 jusqu’à 3,8 GHz", "8 Go de RAM", "100 Go de stockage", "Débit : 1 Gbit/s best effort", "IPv4 incluse", "Localisation : France"],
  },
  {
    id: "vps-max-essential",
    name: "VPS MAX Essential",
    category: "VPS",
    price: 8.16,
    currency: "EUR",
    billing: "par mois",
    specs: ["6 vCore Xeon E5-2690 jusqu’à 3,8 GHz", "32 Go de RAM", "110 Go de stockage", "Débit : 250 Mbits/s", "IPv4 incluse", "Localisation : France"],
  },
  {
    id: "vps-kvm-advanced",
    name: "VPS KVM ADVANCED",
    category: "VPS",
    price: 8.99,
    currency: "EUR",
    billing: "par mois",
    specs: ["8 vCore Xeon E5-2690 jusqu’à 3,8 GHz", "16 Go de RAM", "150 Go de stockage", "Débit : 1 Gbit/s best effort", "IPv4 incluse", "Localisation : France"],
  },
  {
    id: "vps-max-performance",
    name: "VPS MAX Performance",
    category: "VPS",
    price: 12,
    currency: "EUR",
    billing: "par mois",
    specs: ["8 vCore Xeon E5-2690 jusqu’à 3,8 GHz", "32 Go de RAM", "200 Go de stockage", "Débit : 250 Mbits/s", "IPv4 incluse", "Localisation : France"],
  },
  {
    id: "vps-kvm-pro",
    name: "VPS KVM PRO",
    category: "VPS",
    price: 14.99,
    currency: "EUR",
    billing: "par mois",
    specs: ["8 vCore Xeon E5-2690 jusqu’à 3,8 GHz", "32 Go de RAM", "250 Go de stockage", "Débit : 1 Gbit/s best effort", "IPv4 incluse", "Localisation : France"],
  },
  {
    id: "python-free",
    name: "Générique Python",
    category: "Python",
    price: 0,
    currency: "EUR",
    billing: "gratuit",
    specs: ["Python serveur", "700 Mo de RAM", "5 Go de stockage", "Idéal pour bot Discord ou Telegram"],
  },
  {
    id: "rvd-ptero-1",
    name: "RVD-PTERO-1",
    category: "Pterodactyl",
    price: 9.99,
    currency: "EUR",
    billing: "par mois",
    specs: [
      "4 vCPU",
      "8 Go RAM",
      "100 Go SSD Entreprise",
      "1x IPv4",
      "+50 Eggs de serveur",
      "Panel installé",
      "Wings installé",
      "Protection DDoS Stormwall",
      "Base de données MySQL",
      "7j/7 Support",
      "Protection Anti-DDoS",
    ],
  },
  {
    id: "rvd-ptero-2",
    name: "RVD-PTERO-2",
    category: "Pterodactyl",
    price: 15.95,
    currency: "EUR",
    billing: "par mois",
    specs: [
      "8 vCPU",
      "16 Go RAM",
      "120 Go SSD Entreprise",
      "1x IPv4",
      "+50 Eggs de serveur",
      "Panel installé",
      "Wings installé",
      "Protection DDoS Stormwall",
      "Base de données MySQL",
      "7j/7 Support",
      "Protection Anti-DDoS",
    ],
  },
  {
    id: "rvd-ptero-3",
    name: "RVD-PTERO-3",
    category: "Pterodactyl",
    price: 23.99,
    currency: "EUR",
    billing: "par mois",
    specs: [
      "12 vCPU",
      "32 Go RAM",
      "250 Go SSD Entreprise",
      "1x IPv4",
      "+50 Eggs de serveur",
      "Panel installé",
      "Wings installé",
      "Protection DDoS Stormwall",
      "Base de données MySQL",
      "7j/7 Support",
      "Protection Anti-DDoS",
    ],
  },
  {
    id: "minecraft-java-construction",
    name: "Minecraft: Java Edition — Construction",
    category: "Minecraft",
    price: 0.99,
    currency: "EUR",
    billing: "par mois",
    description:
      "Minecraft: Java Edition est un jeu de construction et d'aventure où vous pouvez créer et explorer des mondes générés aléatoirement. Jouez en solo ou avec des amis dans un monde infini rempli de possibilités.",
    specs: [
      "CPU : Intel Xeon E5-2680 v4",
      "Mémoire RAM : DDR4 2400 Mhz",
      "2 vCore",
      "2 Go de RAM",
      "40 Go SSD",
      "Bande passante : 1 Gbps",
      "Slots : Illimité",
      "Bases de données : 1",
      "Protection DDoS Game",
      "Sauvegardes : 1",
      "Datacenter : France",
    ],
    billingOptions: [
      { months: 1, label: "Mois", discount: 0 },
      { months: 3, label: "3 mois", discount: 0.05 },
      { months: 6, label: "6 mois", discount: 0.1 },
      { months: 12, label: "1 an", discount: 0.2 },
    ],
  },
  {
    id: "minecraft-java-vendeur",
    name: "Minecraft: Java Edition — Vendeur",
    category: "Minecraft",
    price: 2.49,
    currency: "EUR",
    billing: "par mois",
    description:
      "Minecraft: Java Edition est un jeu de construction et d'aventure où vous pouvez créer et explorer des mondes générés aléatoirement. Jouez en solo ou avec des amis dans un monde infini rempli de possibilités.",
    specs: [
      "CPU : Intel Xeon E5-2680 v4",
      "Mémoire RAM : DDR4 2400 Mhz",
      "3 vCore",
      "4 Go de RAM",
      "50 Go SSD",
      "Bande passante : 1 Gbps",
      "Slots : Illimité",
      "Bases de données : 2",
      "Protection DDoS Game",
      "Sauvegardes : 1",
      "Datacenter : France",
    ],
    billingOptions: [
      { months: 1, label: "Mois", discount: 0 },
      { months: 3, label: "3 mois", discount: 0.05 },
      { months: 6, label: "6 mois", discount: 0.1 },
      { months: 12, label: "1 an", discount: 0.2 },
    ],
  },
  {
    id: "dedicated-r620-128",
    name: "R620-128",
    category: "Dedicated",
    price: 39.99,
    currency: "EUR",
    billing: "par mois",
    description:
      "Les serveurs dédiés sont des machines physiques qui vous offrent un contrôle total sur votre environnement. Installez le système d'exploitation de votre choix et configurez votre serveur selon vos besoins.",
    setupFee: 9.99,
    specs: [
      "CPU : Xeon E5-2660-V2 · 40 vCore",
      "Mémoire RAM : 128 GB DDR3",
      "Stockage : 2000 GB SSD MX500",
      "Bande passante : 1 Gbps",
      "Protection DDoS : Game",
      "Localisation du datacenter : France",
    ],
    distributions: ["Pterodactyl", "Proxmox", "Virtualizor", "VmWare", "Windows Server"],
    billingOptions: [
      { months: 1, label: "Mois", discount: 0 },
      { months: 3, label: "3 mois", discount: 0.05 },
      { months: 6, label: "6 mois", discount: 0.1 },
      { months: 12, label: "1 an", discount: 0.2 },
    ],
  },
  {
    id: "dedicated-r630-256",
    name: "R630-256",
    category: "Dedicated",
    price: 49.99,
    currency: "EUR",
    billing: "par mois",
    description:
      "Les serveurs dédiés sont des machines physiques qui vous offrent un contrôle total sur votre environnement. Installez le système d'exploitation de votre choix et configurez votre serveur selon vos besoins.",
    setupFee: 9.99,
    specs: [
      "CPU : Xeon E5-2680-V4 · 56 vCore",
      "Mémoire RAM : 128 GB DDR4",
      "Stockage : 1600 GB SSD INTEL DC",
      "Bande passante : 1 Gbps",
      "Protection DDoS : Game",
      "Localisation du datacenter : France",
    ],
    distributions: ["Pterodactyl", "Proxmox", "Virtualizor", "VmWare", "Windows Server"],
    billingOptions: [
      { months: 1, label: "Mois", discount: 0 },
      { months: 3, label: "3 mois", discount: 0.05 },
      { months: 6, label: "6 mois", discount: 0.1 },
      { months: 12, label: "1 an", discount: 0.2 },
    ],
  },
];

function toProductResponse(product: HostingProductDefinition) {
  return { ...product, available: true };
}

router.get("/hosting/products", (_req, res): void => {
  res.json(ListHostingProductsResponse.parse(hostingProducts.map(toProductResponse)));
});

router.get("/hosting/services", requireAuth, async (req, res): Promise<void> => {
  const services = await db
    .select()
    .from(hostingServicesTable)
    .where(eq(hostingServicesTable.userId, getUserId(req)))
    .orderBy(asc(hostingServicesTable.id));
  res.json(
    ListHostingServicesResponse.parse(
      services.map((service) => ({
        id: service.id,
        productId: service.productId,
        name: service.name,
        category: service.category,
        status: service.status,
        price: Number(service.price),
        billing: service.billing,
        specs: (service.specifications as string[]) ?? [],
        createdAt: service.createdAt.toISOString(),
      })),
    ),
  );
});

export default router;