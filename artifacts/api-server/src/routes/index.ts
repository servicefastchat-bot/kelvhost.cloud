import { Router, type IRouter } from "express";
import healthRouter from "./health";
import domainsRouter from "./domains";
import checkoutRouter from "./checkout";

const router: IRouter = Router();

router.use(healthRouter);
router.use(domainsRouter);
router.use(checkoutRouter);

export default router;
