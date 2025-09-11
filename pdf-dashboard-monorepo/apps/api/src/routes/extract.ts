import express, { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { APIResponse, ExtractRequest, ExtractResponse } from '@pdf-dashboard/types';
import { extractWithGemini } from '../services/geminiService';

import Joi from 'joi';
import path from 'path';
import fs from 'fs';

const router = express.Router();

// Validation schema for extract request
const extractSchema = Joi.object({
  fileId: Joi.string().required(),
  fileName: Joi.string().required(),
  model: Joi.string().valid('gemini', 'groq').required()
});

// POST /api/extract - Extract data from PDF using AI
router.post('/extract', asyncHandler(async (req: Request, res: Response<APIResponse<ExtractResponse>>) => {
  // Validate request body
  const { error, value } = extractSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      error: error.details[0].message
    });
  }

  const { fileId, fileName, model }: ExtractRequest & { fileName: string } = value;

  try {
    // Construct file path (adjust this path according to your upload directory structure)
    const uploadsDir = process.env.UPLOADS_DIR || './uploads';
    const filePath = path.join(uploadsDir, fileName);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        error: 'PDF file not found'
      });
    }

    let extractedData: ExtractResponse;

    // Choose AI service based on model parameter
    switch (model) {
      case 'gemini':
        if (!process.env.GEMINI_API_KEY) {
          return res.status(500).json({
            success: false,
            error: 'Gemini API key not configured'
          });
        }
        extractedData = await extractWithGemini(filePath, fileId, fileName);
        break;
        
      default:
        return res.status(400).json({
          success: false,
          error: 'Invalid AI model specified'
        });
    }

    res.json({
      success: true,
      data: extractedData,
      message: `Data extracted successfully using ${model}`
    });

  } catch (error) {
    console.error('Extraction error:', error);
        
    // Handle specific AI service errors
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        return res.status(401).json({
          success: false,
          error: 'AI service authentication failed'
        });
      }
      if (error.message.includes('quota') || error.message.includes('limit')) {
        return res.status(429).json({
          success: false,
          error: 'AI service quota exceeded'
        });
      }
      if (error.message.includes('File not found')) {
        return res.status(404).json({
          success: false,
          error: 'PDF file not found'
        });
      }
    }

    res.status(500).json({
      success: false,
      error: 'Failed to extract data from PDF'
    });
  }
}));

export default router;