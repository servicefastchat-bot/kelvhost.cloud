import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, billingProfilesTable } from "@workspace/db";
import {
  GetBillingCoordinatesResponse,
  UpdateBillingCoordinatesBody,
  UpdateBillingCoordinatesResponse,
} from "@workspace/api-zod";
import { getUserId, requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

const emptyBillingCoordinates = {
  company: "",
  address: "",
  postalCode: "",
  city: "",
  country: "France",
  vatNumber: "",
};

function billingResponse(profile?: typeof billingProfilesTable.$inferSelect) {
  return {
    company: profile?.company ?? emptyBillingCoordinates.company,
    address: profile?.address ?? emptyBillingCoordinates.address,
    postalCode: profile?.postalCode ?? emptyBillingCoordinates.postalCode,
    city: profile?.city ?? emptyBillingCoordinates.city,
    country: profile?.country ?? emptyBillingCoordinates.country,
    vatNumber: profile?.vatNumber ?? emptyBillingCoordinates.vatNumber,
  };
}

router.use("/account", requireAuth);

router.get("/account/billing", async (req, res): Promise<void> => {
  const [profile] = await db
    .select()
    .from(billingProfilesTable)
    .where(eq(billingProfilesTable.userId, getUserId(req)));
  res.json(GetBillingCoordinatesResponse.parse(billingResponse(profile)));
});

router.patch("/account/billing", async (req, res): Promise<void> => {
  const parsed = UpdateBillingCoordinatesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = getUserId(req);
  const values = {
    ...parsed.data,
    userId,
    updatedAt: new Date(),
  };
  const [profile] = await db
    .insert(billingProfilesTable)
    .values(values)
    .onConflictDoUpdate({
      target: billingProfilesTable.userId,
      set: {
        company: values.company,
        address: values.address,
        postalCode: values.postalCode,
        city: values.city,
        country: values.country,
        vatNumber: values.vatNumber,
        updatedAt: values.updatedAt,
      },
    })
    .returning();

  res.json(UpdateBillingCoordinatesResponse.parse(billingResponse(profile)));
});

export default router;