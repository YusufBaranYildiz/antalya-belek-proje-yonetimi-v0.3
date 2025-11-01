import { GoogleGenAI, Type } from "@google/genai";
// FIX: Import TaskPriority as it's required by the Task type and used for default values.
import { Task, TaskPriority } from '../types';

// FIX: Replaced `import.meta.env` with `process.env.API_KEY` to resolve TypeScript errors and align with coding guidelines. The check for the key was removed as it is assumed to be pre-configured.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const suggestTasksForProject = async (title: string, description: string): Promise<Omit<Task, 'id' | 'status'>[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      // FIX: Update prompt to request task priorities from the model.
      contents: `Aşağıdaki yazılım mühendisliği projesine dayanarak, projeyi tamamlamak için bir görev listesi öner.
      
      Proje Başlığı: ${title}
      Proje Açıklaması: ${description}
      
      Kısa ve öz görev adlarından oluşan bir liste sağla. Her görev için 'Düşük', 'Orta' veya 'Yüksek' öncelik seviyesi de belirt.`,
      config: {
        responseMimeType: "application/json",
        // FIX: Update response schema to include the 'priority' field for each task.
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: {
                    type: Type.STRING,
                    description: 'Görevin adı.',
                  },
                  priority: {
                    type: Type.STRING,
                    description: 'Görevin önceliği.',
                    enum: [TaskPriority.Low, TaskPriority.Medium, TaskPriority.High],
                  },
                },
                required: ['name', 'priority'],
              },
            },
          },
          required: ['tasks'],
        },
      },
    });

    const jsonString = response.text;
    const parsed = JSON.parse(jsonString);

    if (parsed.tasks && Array.isArray(parsed.tasks)) {
      // FIX: Map the priority from the response to match the function's return type.
      // FIX: Add missing 'description' and 'comments' properties to match the 'Omit<Task, 'id' | 'status'>' return type.
      return parsed.tasks.map((task: { name: string; priority: TaskPriority }) => ({
        name: task.name,
        priority: task.priority,
        description: '',
        startDate: '',
        endDate: '',
        comments: [],
        tags: [],
        // FIX: Add missing 'assigneeIds' property to match the return type.
        assigneeIds: [],
        attachments: [],
      }));
    }
    return [];
  } catch (error) {
    console.error("Görev önerilirken hata oluştu:", error);
    // Hata durumunda kullanılabilirlik için varsayılan bir görev seti döndür
    // FIX: Add the missing 'priority' property to the fallback task objects to match the return type.
    // FIX: Add missing 'description' and 'comments' properties to fallback tasks to match the return type.
    return [
        // FIX: Add missing 'assigneeIds' property to match the return type.
        { name: 'Proje gereksinimlerini belirle', priority: TaskPriority.Medium, description: '', startDate: '', endDate: '', comments: [], tags: [], assigneeIds: [], attachments: [] },
        // FIX: Add missing 'assigneeIds' property to match the return type.
        { name: 'UI/UX taslakları oluştur', priority: TaskPriority.Medium, description: '', startDate: '', endDate: '', comments: [], tags: [], assigneeIds: [], attachments: [] },
        // FIX: Add missing 'assigneeIds' property to match the return type.
        { name: 'Geliştirme ortamını kur', priority: TaskPriority.Medium, description: '', startDate: '', endDate: '', comments: [], tags: [], assigneeIds: [], attachments: [] },
        // FIX: Add missing 'assigneeIds' property to match the return type.
        { name: 'Ana özellikleri geliştir', priority: TaskPriority.Medium, description: '', startDate: '', endDate: '', comments: [], tags: [], assigneeIds: [], attachments: [] },
        // FIX: Add missing 'assigneeIds' property to match the return type.
        { name: 'Test paketini uygula', priority: TaskPriority.Medium, description: '', startDate: '', endDate: '', comments: [], tags: [], assigneeIds: [], attachments: [] },
        // FIX: Add missing 'assigneeIds' property to match the return type.
        { name: 'Ürünü yayına al', priority: TaskPriority.Medium, description: '', startDate: '', endDate: '', comments: [], tags: [], assigneeIds: [], attachments: [] },
    ];
  }
};
