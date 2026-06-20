import express from "express";
import { investigate } from "../controller/investigationController.js";
import { upload } from "../middleware/uploadMiddleware.js";

const uRouter = express.Router();

uRouter.post("/investigate", upload.array("files", 5), investigate);

export default uRouter;
