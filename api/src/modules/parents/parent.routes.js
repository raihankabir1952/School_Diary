
import express from "express";

import {
    createLink,
    createParentAccount,
    getMyChildController,
    getMyChildrenController,
    getParents,
    getParentRelationships,
    removeLink,
} from "./parent.controller.js";

import {
    verifyAuth,
    allowRoles,
} from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Parent routes — identity always comes from the authenticated session
router.get(
    "/children",
    verifyAuth,
    allowRoles("PARENT"),
    getMyChildrenController
);

router.get(
    "/children/:studentId",
    verifyAuth,
    allowRoles("PARENT"),
    getMyChildController
);

// Admin routes — relationship management is ADMIN only
router.get("/", verifyAuth, allowRoles("ADMIN"), getParents);

router.post(
    "/admin/accounts",
    verifyAuth,
    allowRoles("ADMIN"),
    createParentAccount
);

router.get(
    "/admin/:parentUserId/children",
    verifyAuth,
    allowRoles("ADMIN"),
    getParentRelationships
);

router.post("/admin/links", verifyAuth, allowRoles("ADMIN"), createLink);

router.delete(
    "/admin/links/:parentUserId/:studentId",
    verifyAuth,
    allowRoles("ADMIN"),
    removeLink
);

export default router;
