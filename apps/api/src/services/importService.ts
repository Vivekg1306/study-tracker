import xlsx from 'xlsx';
import { supabase } from '../lib/supabase.js';

export interface ImportRow {
  Skill: string;
  'Roadmap Title': string;
  Topic: string;
  'Subtopic (optional)': string;
  'Estimated Minutes': number;
  Order: number;
}

export interface ImportResult {
  success: boolean;
  message: string;
  stats: {
    totalRows: number;
    skillsCreated: number;
    roadmapsCreated: number;
    topicsCreated: number;
    subtopicsCreated: number;
  };
  errors: string[];
}

export async function importRoadmapFromExcel(
  filePath: string,
  userId: string
): Promise<ImportResult> {
  const result: ImportResult = {
    success: false,
    message: '',
    stats: {
      totalRows: 0,
      skillsCreated: 0,
      roadmapsCreated: 0,
      topicsCreated: 0,
      subtopicsCreated: 0,
    },
    errors: [],
  };

  try {
    // Read Excel file
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows: ImportRow[] = xlsx.utils.sheet_to_json(sheet);

    if (!rows || rows.length === 0) {
      result.errors.push('Excel file is empty or invalid');
      return result;
    }

    result.stats.totalRows = rows.length;

    // Track created entities to avoid duplicates
    const skillsMap = new Map<string, string>(); // skillName -> skillId
    const roadmapsMap = new Map<string, string>(); // skillName_roadmapTitle -> roadmapId

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2; // Excel row number (1-indexed + header)

      try {
        // Validate required fields
        if (!row.Skill || !row.Topic) {
          result.errors.push(`Row ${rowNum}: Missing required fields (Skill or Topic)`);
          continue;
        }

        const skillName = String(row.Skill).trim();
        const roadmapTitle = String(row['Roadmap Title'] || 'Main Roadmap').trim();
        const topicTitle = String(row.Topic).trim();
        const subtopicTitle = row['Subtopic (optional)'] ? String(row['Subtopic (optional)']).trim() : null;
        const estMinutes = parseInt(String(row['Estimated Minutes'] || 60));
        const orderIndex = parseInt(String(row.Order || i + 1));

        // 1️⃣ Get or create skill
        let skillId = skillsMap.get(skillName);
        if (!skillId) {
          // Check if skill exists
          const { data: existingSkill } = await supabase
            .from('skills')
            .select('id')
            .eq('user_id', userId)
            .eq('title', skillName)
            .maybeSingle();

          if (existingSkill) {
            skillId = existingSkill.id;
          } else {
            // Create new skill
            const { data: newSkill, error: skillError } = await supabase
              .from('skills')
              .insert([
                {
                  user_id: userId,
                  title: skillName,
                  description: `Imported skill: ${skillName}`,
                },
              ])
              .select()
              .single();

            if (skillError) {
              result.errors.push(`Row ${rowNum}: Failed to create skill - ${skillError.message}`);
              continue;
            }

            skillId = newSkill.id;
            result.stats.skillsCreated++;
          }

          skillsMap.set(skillName, skillId);
        }

        // 2️⃣ Get or create roadmap
        const roadmapKey = `${skillName}_${roadmapTitle}`;
        let roadmapId = roadmapsMap.get(roadmapKey);

        if (!roadmapId) {
          // Check if roadmap exists
          const { data: existingRoadmap } = await supabase
            .from('roadmaps')
            .select('id')
            .eq('skill_id', skillId)
            .eq('title', roadmapTitle)
            .maybeSingle();

          if (existingRoadmap) {
            roadmapId = existingRoadmap.id;
          } else {
            // Create new roadmap
            const { data: newRoadmap, error: roadmapError } = await supabase
              .from('roadmaps')
              .insert([
                {
                  skill_id: skillId,
                  title: roadmapTitle,
                },
              ])
              .select()
              .single();

            if (roadmapError) {
              result.errors.push(`Row ${rowNum}: Failed to create roadmap - ${roadmapError.message}`);
              continue;
            }

            roadmapId = newRoadmap.id;
            result.stats.roadmapsCreated++;
          }

          roadmapsMap.set(roadmapKey, roadmapId);
        }

        // 3️⃣ Create topic
        const { data: newTopic, error: topicError } = await supabase
          .from('topics')
          .insert([
            {
              roadmap_id: roadmapId,
              title: topicTitle,
              est_minutes: estMinutes,
              order_index: orderIndex,
              parent_topic_id: null,
            },
          ])
          .select()
          .single();

        if (topicError) {
          result.errors.push(`Row ${rowNum}: Failed to create topic - ${topicError.message}`);
          continue;
        }

        result.stats.topicsCreated++;

        // 4️⃣ Create subtopic if specified
        if (subtopicTitle && newTopic) {
          const { error: subtopicError } = await supabase
            .from('topics')
            .insert([
              {
                roadmap_id: roadmapId,
                parent_topic_id: newTopic.id,
                title: subtopicTitle,
                est_minutes: Math.round(estMinutes / 2), // Half of parent topic time
                order_index: 1,
              },
            ]);

          if (subtopicError) {
            result.errors.push(`Row ${rowNum}: Failed to create subtopic - ${subtopicError.message}`);
          } else {
            result.stats.subtopicsCreated++;
          }
        }
      } catch (rowError: any) {
        result.errors.push(`Row ${rowNum}: ${rowError.message}`);
      }
    }

    // Set success status
    result.success = result.stats.topicsCreated > 0;
    result.message = result.success
      ? `Successfully imported ${result.stats.topicsCreated} topics across ${result.stats.skillsCreated} new skills and ${result.stats.roadmapsCreated} roadmaps`
      : 'Import failed - no topics were created';

    return result;
  } catch (error: any) {
    result.errors.push(`File processing error: ${error.message}`);
    return result;
  }
}

export function validateExcelFile(filePath: string): { valid: boolean; error?: string } {
  try {
    const workbook = xlsx.readFile(filePath);
    
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return { valid: false, error: 'Excel file has no sheets' };
    }

    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows: any[] = xlsx.utils.sheet_to_json(sheet);

    if (rows.length === 0) {
      return { valid: false, error: 'Excel file is empty' };
    }

    // Check for required columns
    const firstRow = rows[0];
    const requiredColumns = ['Skill', 'Topic'];
    const missingColumns = requiredColumns.filter((col) => !(col in firstRow));

    if (missingColumns.length > 0) {
      return {
        valid: false,
        error: `Missing required columns: ${missingColumns.join(', ')}`,
      };
    }

    return { valid: true };
  } catch (error: any) {
    return { valid: false, error: `Failed to read Excel file: ${error.message}` };
  }
}

