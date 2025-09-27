import axios from 'axios';
import FormData from 'form-data';
import userModel from '../models/userModel.js';

// Controller to generate image from prompt
export const generateImage = async (req, res) => {
  try {
    const { userId, prompt } = req.body;

    // Check if prompt is provided
    if (!prompt || prompt.trim() === '') {
      return res.status(400).json({ success: false, message: 'Prompt is required' });
    }

    // Fetch user by ID
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Create FormData for Clipdrop
    const formdata = new FormData();
    formdata.append('prompt', prompt);

    // Call Clipdrop API
    const { data } = await axios.post('https://clipdrop-api.co/text-to-image/v1', formdata, {
      headers: {
        'x-api-key': process.env.CLIPDROP_API,
        ...formdata.getHeaders() // Important for multipart/form-data
      },
      responseType: 'arraybuffer'
    });

    // Convert arrayBuffer to base64
    const base64Image = Buffer.from(data, 'binary').toString('base64');
    const resultImage = `data:image/png;base64,${base64Image}`;

    // Deduct 1 credit from user (optional, remove for testing)
    await userModel.findByIdAndUpdate(user._id, { creditBalance: user.creditBalance - 1 });

    // Send response
    res.status(200).json({
      success: true,
      message: 'Image generated successfully',
      resultImage,
      creditBalance: user.creditBalance - 1
    });

  } catch (error) {
    console.error('Error generating image:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || error.message
    });
  }
};
