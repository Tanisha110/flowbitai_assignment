import express, { Request, Response } from 'express';
import multer from 'multer';
import { put } from '@vercel/blob';
import { asyncHandler } from '../middleware/errorHandler';
import { APIResponse, UploadResponse } from '@pdf-dashboard/types';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Multer configuration for in-memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
});

// POST /api/upload - Upload PDF file
router.post('/upload', upload.single('pdf'), asyncHandler(async (req: Request, res: Response<APIResponse<UploadResponse>>) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: 'No PDF file provided'
    });
  }

  try {
    // Generate unique file ID
    const fileId = crypto.randomUUID();
    const fileName = req.file.originalname;
    
    // Upload to Vercel Blob with explicit type casting
    const blob = await put(`pdfs/${fileId}-${fileName}`, req.file.buffer as any, {
      access: 'public',
      contentType: 'application/pdf',
    });

    console.log('File uploaded to blob:', blob.url);

    res.status(201).json({
      success: true,
      data: {
        fileId,
        fileName
      },
      message: 'PDF uploaded successfully'
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to upload file'
    });
  }
}));

// GET /api/files/:fileId - Get file URL for viewing
router.get('/files/:fileId', asyncHandler(async (req: Request, res: Response) => {
  const { fileId } = req.params;
  
  try {
    // In production, you might want to validate the fileId exists in your database
    // For now, we'll construct the blob URL
    const blobUrl = `https://your-blob-store.public.blob.vercel-storage.com/pdfs/${fileId}`;
    
    res.json({
      success: true,
      data: {
        fileId,
        url: blobUrl
      }
    });
  } catch (error) {
    console.error('File retrieval error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve file'
    });
  }
}));

export default router;