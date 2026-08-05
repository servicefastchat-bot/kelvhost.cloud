import { Router, type IRouter } from "express";
import { asc, eq } from "drizzle-orm";
import { db, hostingServicesTable } from "@workspace/db";
import { ListHostingProductsResponse, ListHostingServicesResponse } from "@workspace/api-zod";
import { getUserId, requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

type HostingProductDefinition = {
  id: string;
  name: string;
  category: "VPS" | "Python" | "Pterodactyl";
  price: number;
  currency: string;
  billing: string;
  specs: string[];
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