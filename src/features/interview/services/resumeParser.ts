export interface ParsedResume {
  rawText: string;
  detectedSkills: string[];
  detectedRoles: string[];
  seniorityEstimate: string;
  keyProjects: string[];
}

const COMMON_TECH_SKILLS = [
  'TypeScript', 'JavaScript', 'Python', 'Java', 'C++', 'Go', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin',
  'React', 'Next.js', 'Vue', 'Angular', 'Node.js', 'Express', 'Django', 'FastAPI', 'Spring Boot',
  'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Cassandra', 'Elasticsearch', 'DynamoDB',
  'AWS', 'Google Cloud', 'GCP', 'Azure', 'Docker', 'Kubernetes', 'Terraform', 'Kafka', 'GraphQL',
  'System Design', 'Microservices', 'CI/CD', 'Machine Learning', 'PyTorch', 'TensorFlow', 'REST API',
  'Tailwind CSS', 'Redux', 'Zustand', 'Git', 'Linux',
];

function extractPdfOperators(text: string): string {
  const tjMatches = text.match(/\(([^()]{2,200})\)\s*Tj/g);
  if (!tjMatches || tjMatches.length === 0) return '';
  return tjMatches
    .map((m) => m.replace(/^[\s(]+|[)\sTj]+$/g, ''))
    .filter((t) => /[a-zA-Z]{2,}/.test(t))
    .join(' ');
}

async function decompressFlateStreams(bytes: Uint8Array): Promise<string> {
  if (typeof DecompressionStream === 'undefined') return '';
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  const chunks: string[] = [];

  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(latin1)) !== null) {
    const startOffset = match.index + match[0].indexOf(match[1]);
    const endOffset = startOffset + match[1].length;
    const rawStream = bytes.slice(startOffset, endOffset);

    try {
      const ds = new DecompressionStream('deflate');
      const writer = ds.writable.getWriter();
      void writer.write(rawStream);
      void writer.close();
      const decompressed = await new Response(ds.readable).text();
      const extracted = extractPdfOperators(decompressed);
      if (extracted) chunks.push(extracted);
    } catch {
      // Stream may not be zlib-compressed; skip safely
    }
  }

  return chunks.join(' ').trim();
}

export class ResumeParserService {
  public async extractTextFromFile(file: File): Promise<string> {
    const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';

    if (isPdf) {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const rawString = new TextDecoder('latin1').decode(bytes);

      // 1. Try uncompressed Tj operators
      let textContent = extractPdfOperators(rawString);

      // 2. Try zlib/FlateDecode streams via native DecompressionStream
      if (textContent.length < 50) {
        const decompressedText = await decompressFlateStreams(bytes);
        if (decompressedText.length > textContent.length) {
          textContent = decompressedText;
        }
      }

      if (textContent.trim().length > 30) {
        return textContent.trim();
      }

      throw new Error(
        'Could not extract plain text from this PDF (it may use custom font encoding or be scanned). Please paste your resume text or upload a .txt / .md file.'
      );
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        resolve((e.target?.result as string) || '');
      };
      reader.onerror = () => reject(new Error('Failed to read the uploaded file.'));
      reader.readAsText(file);
    });
  }

  public parseText(text: string): ParsedResume {
    const lower = text.toLowerCase();
    const detectedSkills: string[] = [];

    for (const skill of COMMON_TECH_SKILLS) {
      const regex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (regex.test(text)) {
        detectedSkills.push(skill);
      }
    }

    let seniorityEstimate = 'Mid-level';
    if (
      lower.includes('staff') ||
      lower.includes('principal') ||
      lower.includes('director') ||
      lower.includes('10+ years')
    ) {
      seniorityEstimate = 'Staff / Principal';
    } else if (
      lower.includes('senior') ||
      lower.includes('lead') ||
      lower.includes('5+ years') ||
      lower.includes('6 years') ||
      lower.includes('7 years')
    ) {
      seniorityEstimate = 'Senior';
    } else if (
      lower.includes('junior') ||
      lower.includes('intern') ||
      lower.includes('entry level') ||
      lower.includes('fresh graduate') ||
      lower.includes('0-1 years')
    ) {
      seniorityEstimate = 'Entry Level / Associate';
    }

    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const keyProjects: string[] = [];

    for (const line of lines) {
      if (
        /^(project|built|designed|architected|developed|created|implemented|optimized):?/i.test(
          line
        ) &&
        line.length > 20 &&
        line.length < 160
      ) {
        keyProjects.push(line);
      }
    }

    const detectedRoles: string[] = [];
    if (/frontend|react|vue|web/i.test(text)) detectedRoles.push('Frontend Engineer');
    if (/backend|api|database|microservice/i.test(text)) detectedRoles.push('Backend Engineer');
    if (/full.?stack/i.test(text)) detectedRoles.push('Full Stack Engineer');
    if (/machine learning|ml|ai|deep learning/i.test(text)) detectedRoles.push('ML/AI Engineer');
    if (detectedRoles.length === 0) detectedRoles.push('Software Engineer');

    return {
      rawText: text,
      detectedSkills: Array.from(new Set(detectedSkills)),
      detectedRoles,
      seniorityEstimate,
      keyProjects: keyProjects.slice(0, 4),
    };
  }
}

export const resumeParserService = new ResumeParserService();
