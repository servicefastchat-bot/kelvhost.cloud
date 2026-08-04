import { Router, type IRouter } from "express";
import healthRouter from "./health";
import domainsRouter from "./domains";
import checkoutRouter from "./checkout";
import hostingRouter from "./hosting";
import ticketsRouter from "./tickets";

const router: IRouter = Router();

router.use(healthRouter);
router.use(domainsRouter);
router.use(checkoutRouter);
router.use(hostingRouter);
router.use(ticketsRouter);

export default router;
