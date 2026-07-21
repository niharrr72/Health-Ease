import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema({
    upiQrCode: { type: String, default: "" },
    // You can add more global settings here in the future
});

const settingsModel = mongoose.models.settings || mongoose.model("settings", settingsSchema);
export default settingsModel;
