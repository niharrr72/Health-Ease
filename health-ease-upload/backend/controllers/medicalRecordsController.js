import userModel from "../models/userModel.js";

// API to add medical history entry
export const addMedicalHistory = async (req, res) => {
    try {
        const { userId, description, date } = req.body

        if (!description || !date) {
            return res.json({ success: false, message: 'Description and date are required' })
        }

        const user = await userModel.findById(userId)
        if (!user) {
            return res.json({ success: false, message: 'User not found' })
        }

        if (!user.medicalHistory) {
            user.medicalHistory = []
        }

        user.medicalHistory.push({ description, date: new Date(date) })
        await user.save()

        res.json({ success: true, message: 'Medical history added successfully' })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// API to update medical history entry
export const updateMedicalHistory = async (req, res) => {
    try {
        const { userId, description, date } = req.body
        const { id } = req.params

        const user = await userModel.findById(userId)
        if (!user) {
            return res.json({ success: false, message: 'User not found' })
        }

        const historyEntry = user.medicalHistory.id(id)
        if (!historyEntry) {
            return res.json({ success: false, message: 'Medical history entry not found' })
        }

        if (description) historyEntry.description = description
        if (date) historyEntry.date = new Date(date)

        await user.save()

        res.json({ success: true, message: 'Medical history updated successfully' })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// API to delete medical history entry
export const deleteMedicalHistory = async (req, res) => {
    try {
        const { userId } = req.body
        const { id } = req.params
        console.log('Delete History Request:', { userId, id })

        const user = await userModel.findById(userId)
        if (!user) {
            return res.json({ success: false, message: 'User not found' })
        }

        user.medicalHistory.pull({ _id: id })
        await user.save()

        res.json({ success: true, message: 'Medical history deleted successfully' })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// API to upload prescription image
export const uploadPrescription = async (req, res) => {
    try {
        const { userId } = req.body
        const imageFile = req.file

        if (!imageFile) {
            return res.json({ success: false, message: 'No image file provided' })
        }

        const user = await userModel.findById(userId)
        if (!user) {
            return res.json({ success: false, message: 'User not found' })
        }

        // Defensive check
        if (!user.prescriptions) {
            user.prescriptions = []
        }

        // Store relative path
        const filename = imageFile.filename
        user.prescriptions.push({ filename })
        await user.save()

        res.json({ success: true, message: 'Prescription uploaded successfully' })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// API to delete prescription
export const deletePrescription = async (req, res) => {
    try {
        const { userId } = req.body
        const { filename } = req.params
        console.log('Delete Prescription Request:', { userId, filename })

        const user = await userModel.findById(userId)
        if (!user) {
            return res.json({ success: false, message: 'User not found' })
        }

        // Remove from database
        user.prescriptions = user.prescriptions.filter(p => p.filename !== filename)
        await user.save()

        // Delete file from filesystem
        const fs = await import('fs')
        const path = await import('path')
        const filePath = path.join('uploads', filename)

        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath)
        }

        res.json({ success: true, message: 'Prescription deleted successfully' })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}
