import { Router, type IRouter } from "express";
import healthRouter from "./health";
import accountsRouter from "./accounts";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(accountsRouter);
router.use(adminRouter);

export default router;
