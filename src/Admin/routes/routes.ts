import express from 'express';
import { uploader } from "../../utils/upload";
import { editQrHandler, getQrComtroller, setQrHandler } from "../controller/qr.controller";
import { createAdminSessionHandler, deleteSessionHandler, getAdminSessionsHandler, getAllUsersWithKycAndPlan, updateKycStatus } from "../controller/session.controller";
import { createAdminHandler } from '../controller/user.controller';
import { requireAdmin } from "../middlewares/requiredAdmin";
import validateResorces from "../middlewares/validateResource";
import { createAdminSchema } from "../schema/admin.schema";
import { createSessionSchema } from '../schema/session.schema';
import { getAllUsersWithPlan } from '../controller/session.controller';
import { updatePlanStatus } from '../controller/admin.planstatus.controller';



const Adminroutes = express.Router()

    Adminroutes.post('/api/admin',validateResorces(createAdminSchema),createAdminHandler)
    Adminroutes.post('/api/admin/sessions',validateResorces(createSessionSchema),createAdminSessionHandler)
    Adminroutes.get('/api/admin/sessions', requireAdmin ,getAdminSessionsHandler);
    Adminroutes.delete("/api/admin/sessions", requireAdmin, deleteSessionHandler);
    Adminroutes.get("/api/user/Alldetails",getAllUsersWithKycAndPlan)

    Adminroutes.get("/api/user/Allplandetails",getAllUsersWithPlan);



    Adminroutes.put("/api/admin/kyc/update/:id",requireAdmin,updateKycStatus)
    Adminroutes.put("/api/admin/plan/update/:id",requireAdmin,updatePlanStatus);

    //for upload qr
    Adminroutes.post('/api/admin/session/qr',requireAdmin,uploader.single('qr'),setQrHandler)
    // Adminroutes.post('/admin/session/qr',uploader.single('qr'),setQrHandler)
   Adminroutes.put('/api/admin/session/qr-edit',requireAdmin,uploader.single("qr"),editQrHandler)
//    Adminroutes.put('/admin/session/qr-edit',uploader.single("qr"),editQrHandler)
   Adminroutes.get('/api/admin/qr',getQrComtroller)
   
export default Adminroutes;
