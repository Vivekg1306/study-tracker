import { Router, Response } from 'express';
import { z } from 'zod';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase.js';
import * as notesService from '../services/notesService.js';

export const notesRouter = Router();

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max file size
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'application/pdf',
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images and PDFs are allowed.'));
    }
  },
});

// Validation schemas
const createNoteSchema = z.object({
  skillId: z.string().uuid().optional(),
  topicId: z.string().uuid().optional(),
  title: z.string().optional(),
  body: z.string().optional(),
  tags: z.array(z.string()).optional(),
  is_favorite: z.boolean().optional(),
});

const updateNoteSchema = z.object({
  title: z.string().optional(),
  body: z.string().optional(),
  tags: z.array(z.string()).optional(),
  is_favorite: z.boolean().optional(),
});

const linkNoteSchema = z.object({
  sessionId: z.string().uuid().optional(),
  quizAttemptId: z.string().uuid().optional(),
}).refine(
  data => (data.sessionId && !data.quizAttemptId) || (!data.sessionId && data.quizAttemptId),
  { message: 'Provide either sessionId or quizAttemptId, not both' }
);

// POST /api/notes - Create a new note
notesRouter.post(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const input = createNoteSchema.parse(req.body);
      
      const note = await notesService.createNote(req.userId!, input);
      
      res.status(201).json(note);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        res.status(400).json({ error: 'Invalid input', details: error.errors });
        return;
      }
      console.error('Create note error:', error);
      res.status(500).json({ error: 'Failed to create note', details: error.message });
    }
  }
);

// GET /api/notes - Get notes with filters
notesRouter.get(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const params: notesService.NotesQueryParams = {
        skillId: req.query.skillId as string,
        topicId: req.query.topicId as string,
        q: req.query.q as string,
        tags: req.query.tags ? (Array.isArray(req.query.tags) ? req.query.tags : [req.query.tags]) as string[] : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0,
        sortBy: (req.query.sortBy as any) || 'created_at',
        sortOrder: (req.query.sortOrder as any) || 'desc',
      };

      const result = await notesService.getNotes(req.userId!, params);
      
      res.json(result);
    } catch (error: any) {
      console.error('Get notes error:', error);
      res.status(500).json({ error: 'Failed to fetch notes', details: error.message });
    }
  }
);

// GET /api/notes/:id - Get a single note
notesRouter.get(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const note = await notesService.getNoteById(req.userId!, req.params.id);
      res.json(note);
    } catch (error: any) {
      console.error('Get note error:', error);
      res.status(404).json({ error: 'Note not found', details: error.message });
    }
  }
);

// PUT /api/notes/:id - Update a note
notesRouter.put(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const input = updateNoteSchema.parse(req.body);
      
      const note = await notesService.updateNote(req.userId!, req.params.id, input);
      
      res.json(note);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        res.status(400).json({ error: 'Invalid input', details: error.errors });
        return;
      }
      console.error('Update note error:', error);
      res.status(500).json({ error: 'Failed to update note', details: error.message });
    }
  }
);

// DELETE /api/notes/:id - Delete a note
notesRouter.delete(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      await notesService.deleteNote(req.userId!, req.params.id);
      res.json({ success: true, message: 'Note deleted' });
    } catch (error: any) {
      console.error('Delete note error:', error);
      res.status(500).json({ error: 'Failed to delete note', details: error.message });
    }
  }
);

// GET /api/notes/:id/attachments - Get attachments for a note
notesRouter.get(
  '/:id/attachments',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const attachments = await notesService.getNoteAttachments(req.userId!, req.params.id);
      res.json(attachments);
    } catch (error: any) {
      console.error('Get attachments error:', error);
      res.status(500).json({ error: 'Failed to fetch attachments', details: error.message });
    }
  }
);

// POST /api/notes/:id/attachments - Upload an attachment
notesRouter.post(
  '/:id/attachments',
  authenticateToken,
  upload.single('file'),
  async (req: AuthRequest, res: Response) => {
    let filePath: string | undefined;

    try {
      if (!req.file) {
        res.status(400).json({ error: 'No file uploaded' });
        return;
      }

      const noteId = req.params.id;
      filePath = req.file.path;

      // Verify note ownership
      await notesService.getNoteById(req.userId!, noteId);

      // Upload to Supabase Storage
      const fileExt = path.extname(req.file.originalname);
      const fileName = `${noteId}/${Date.now()}${fileExt}`;
      
      const fileBuffer = fs.readFileSync(filePath);
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('note-attachments')
        .upload(fileName, fileBuffer, {
          contentType: req.file.mimetype,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('note-attachments')
        .getPublicUrl(fileName);

      // Create attachment record
      const attachment = await notesService.createAttachment(
        req.userId!,
        noteId,
        req.file.originalname,
        urlData.publicUrl,
        req.file.mimetype,
        req.file.size
      );

      // Clean up uploaded file
      try {
        fs.unlinkSync(filePath);
      } catch (cleanupError) {
        console.error('Failed to delete temporary file:', cleanupError);
      }

      res.status(201).json(attachment);
    } catch (error: any) {
      // Clean up uploaded file on error
      if (filePath) {
        try {
          fs.unlinkSync(filePath);
        } catch (cleanupError) {
          console.error('Failed to delete temporary file:', cleanupError);
        }
      }

      console.error('Upload attachment error:', error);
      res.status(500).json({ error: 'Failed to upload attachment', details: error.message });
    }
  }
);

// DELETE /api/notes/:id/attachments/:attachmentId - Delete an attachment
notesRouter.delete(
  '/:id/attachments/:attachmentId',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { id: noteId, attachmentId } = req.params;
      
      // Get attachment to find the file path
      const attachments = await notesService.getNoteAttachments(req.userId!, noteId);
      const attachment = attachments.find(a => a.id === attachmentId);
      
      if (!attachment) {
        res.status(404).json({ error: 'Attachment not found' });
        return;
      }

      // Delete from storage
      const urlParts = attachment.url.split('/note-attachments/');
      if (urlParts.length === 2) {
        const filePath = urlParts[1];
        await supabase.storage.from('note-attachments').remove([filePath]);
      }

      // Delete attachment record
      await notesService.deleteAttachment(req.userId!, noteId, attachmentId);
      
      res.json({ success: true, message: 'Attachment deleted' });
    } catch (error: any) {
      console.error('Delete attachment error:', error);
      res.status(500).json({ error: 'Failed to delete attachment', details: error.message });
    }
  }
);

// POST /api/notes/:id/link - Link note to session or quiz attempt
notesRouter.post(
  '/:id/link',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const input = linkNoteSchema.parse(req.body);
      const noteId = req.params.id;

      if (input.sessionId) {
        await notesService.linkNoteToSession(req.userId!, noteId, input.sessionId);
      } else if (input.quizAttemptId) {
        await notesService.linkNoteToQuizAttempt(req.userId!, noteId, input.quizAttemptId);
      }

      res.json({ success: true, message: 'Note linked successfully' });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        res.status(400).json({ error: 'Invalid input', details: error.errors });
        return;
      }
      console.error('Link note error:', error);
      res.status(500).json({ error: 'Failed to link note', details: error.message });
    }
  }
);

// GET /api/notes/:id/links - Get links for a note
notesRouter.get(
  '/:id/links',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const links = await notesService.getNoteLinks(req.userId!, req.params.id);
      res.json(links);
    } catch (error: any) {
      console.error('Get links error:', error);
      res.status(500).json({ error: 'Failed to fetch links', details: error.message });
    }
  }
);

// GET /api/notes/export - Export notes as markdown
notesRouter.get(
  '/export/markdown',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const params: notesService.NotesQueryParams = {
        skillId: req.query.skillId as string,
        topicId: req.query.topicId as string,
      };

      const markdown = await notesService.exportNotesAsMarkdown(req.userId!, params);
      
      res.setHeader('Content-Type', 'text/markdown');
      res.setHeader('Content-Disposition', 'attachment; filename="my-study-notes.md"');
      res.send(markdown);
    } catch (error: any) {
      console.error('Export notes error:', error);
      res.status(500).json({ error: 'Failed to export notes', details: error.message });
    }
  }
);

