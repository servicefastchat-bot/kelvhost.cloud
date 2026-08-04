import { Router, type IRouter } from "express";
import healthRouter from "./health";
import domainsRouter from "./domains";
import checkoutRouter from "./checkout";
import hostingRouter from "./hosting";
import ticketsRouter from "./tickets";
import invoicesRouter from "./invoices";
import adminRouter from "./admin";
import accountRouter from "./account";

const router: IRouter = Router();

router.use(healthRouter);
router.use(domainsRouter);
router.use(checkoutRouter);
router.use(hostingRouter);
router.use(ticketsRouter);
router.use(invoicesRouter);
router.use(adminRouter);
router.use(accountRouter);

export default router;
