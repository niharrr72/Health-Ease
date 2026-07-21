import express from 'express';
import { registerUser, loginUser, getProfile, updateProfile, bookAppointment, listAppointment, cancelAppointment, markPaid } from '../controllers/userController.js';
import { getSettings } from '../controllers/adminController.js';
import { addMedicalHistory, updateMedicalHistory, deleteMedicalHistory, uploadPrescription, deletePrescription } from '../controllers/medicalRecordsController.js';
import authUser from '../middlewares/authUser.js';
import upload from '../middlewares/multer.js';

const userRouter = express.Router();

userRouter.post("/register", registerUser)
userRouter.post("/login", loginUser)
userRouter.get("/get-profile", authUser, getProfile)
userRouter.post("/update-profile", upload.single('image'), authUser, updateProfile)
userRouter.post("/book-appointment", authUser, bookAppointment)
userRouter.get("/appointments", authUser, listAppointment)
userRouter.post("/cancel-appointment", authUser, cancelAppointment)
userRouter.post("/mark-paid", authUser, markPaid)
userRouter.get("/settings", getSettings)

// Medical History Routes
userRouter.post("/medical-history/add", authUser, addMedicalHistory)
userRouter.put("/medical-history/update/:id", authUser, updateMedicalHistory)
userRouter.post("/medical-history/delete/:id", authUser, deleteMedicalHistory)

// Prescriptions Routes
userRouter.post("/prescriptions/upload", upload.single('prescription'), authUser, uploadPrescription)
userRouter.post("/prescriptions/delete/:filename", authUser, deletePrescription)







export default userRouter;