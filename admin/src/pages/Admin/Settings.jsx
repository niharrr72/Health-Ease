import React, { useContext, useState, useEffect } from 'react'
import { AdminContext } from '../../context/AdminContext'
import { toast } from 'react-toastify'
import axios from 'axios'
import { assets } from '../../assets/assets'

const Settings = () => {
    const { backendUrl, aToken } = useContext(AdminContext)
    const [qrImage, setQrImage] = useState(false)
    const [existingQr, setExistingQr] = useState('')

    const fetchSettings = async () => {
        try {
            const { data } = await axios.get(backendUrl + '/api/admin/settings', { headers: { aToken } })
            if (data.success && data.settings) {
                setExistingQr(data.settings.upiQrCode)
            }
        } catch (error) {
            console.log(error)
        }
    }

    const onSubmitHandler = async (event) => {
        event.preventDefault()
        try {
            if (!qrImage) {
                return toast.error('Please select an image')
            }
            const formData = new FormData()
            formData.append('image', qrImage)

            const { data } = await axios.post(backendUrl + '/api/admin/update-qr', formData, { headers: { aToken } })
            if (data.success) {
                toast.success(data.message)
                setExistingQr(data.upiQrCode)
                setQrImage(false)
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            console.log(error)
            toast.error(error.message)
        }
    }

    useEffect(() => {
        if (aToken) {
            fetchSettings()
        }
    }, [aToken])

    return (
        <form onSubmit={onSubmitHandler} className='m-5 w-full'>
            <p className='mb-3 text-lg font-medium'>Payment Settings</p>
            <div className='bg-white px-8 py-8 border rounded w-full max-w-4xl max-h-[80vh] overflow-y-scroll'>
                <div className='flex items-center gap-4 mb-8 text-gray-500'>
                    <label htmlFor="qr-image">
                        <img className='w-32 h-32 bg-gray-100 rounded cursor-pointer object-cover' src={qrImage ? URL.createObjectURL(qrImage) : existingQr || assets.upload_area} alt="" />
                    </label>
                    <input onChange={(e) => setQrImage(e.target.files[0])} type="file" id="qr-image" hidden />
                    <p>Upload UPI QR Code<br /> (Displayed to patients at checkout)</p>
                </div>
                <button type='submit' className='bg-primary px-10 py-3 mt-4 text-white rounded-full'>Update QR Code</button>
            </div>
        </form>
    )
}

export default Settings
