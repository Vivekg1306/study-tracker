import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { importRoadmapFromExcel, validateExcelFile } from '../services/importService.js';

export const importsRouter = Router();

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max file size
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.xlsx' || ext === '.xls' || ext === '.csv') {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files (.xlsx, .xls) are allowed'));
    }
  },
});

// POST /api/imports/roadmap - Import roadmap from Excel
importsRouter.post(
  '/roadmap',
  authenticateToken,
  upload.single('file'),
  async (req: AuthRequest, res: Response) => {
    let filePath: string | undefined;

    try {
      if (!req.file) {
        res.status(400).json({ error: 'No file uploaded' });
        return;
      }

      filePath = req.file.path;

      // Validate Excel file
      const validation = validateExcelFile(filePath);
      if (!validation.valid) {
        res.status(400).json({ error: validation.error });
        return;
      }

      // Import roadmap
      const result = await importRoadmapFromExcel(filePath, req.userId!);

      // Clean up uploaded file
      try {
        fs.unlinkSync(filePath);
      } catch (cleanupError) {
        console.error('Failed to delete uploaded file:', cleanupError);
      }

      if (result.success) {
        res.json({
          success: true,
          message: result.message,
          stats: result.stats,
          errors: result.errors.length > 0 ? result.errors : undefined,
        });
      } else {
        res.status(400).json({
          success: false,
          message: result.message,
          errors: result.errors,
        });
      }
    } catch (error: any) {
      // Clean up uploaded file on error
      if (filePath) {
        try {
          fs.unlinkSync(filePath);
        } catch (cleanupError) {
          console.error('Failed to delete uploaded file:', cleanupError);
        }
      }

      console.error('Import error:', error);
      res.status(500).json({
        error: 'Failed to import roadmap',
        details: error.message,
      });
    }
  }
);

// GET /api/imports/template - Download Excel template
importsRouter.get('/template', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const templateContent = `Skill,Roadmap Title,Topic,Subtopic (optional),Estimated Minutes,Order
ReactJS,Main Roadmap,Introduction to React,,60,1
ReactJS,Main Roadmap,JSX Basics,,90,2
ReactJS,Main Roadmap,Components and Props,Functional Components,120,3
ReactJS,Main Roadmap,Components and Props,Class Components,120,4
ReactJS,Main Roadmap,State Management,useState Hook,90,5
ReactJS,Main Roadmap,State Management,useEffect Hook,90,6
ReactJS,Main Roadmap,Hooks Advanced,useContext,60,7
ReactJS,Main Roadmap,Routing,React Router Basics,120,8
JavaScript,ES6+ Features,Arrow Functions,,45,1
JavaScript,ES6+ Features,Destructuring,,45,2
JavaScript,ES6+ Features,Promises and Async/Await,,90,3
Python,Data Structures,Lists and Tuples,,60,1
Python,Data Structures,Dictionaries,,60,2
Python,Data Structures,Sets,,45,3`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="roadmap-import-template.csv"');
    res.send(templateContent);
  } catch (error: any) {
    console.error('Template download error:', error);
    res.status(500).json({ error: 'Failed to generate template' });
  }
});

