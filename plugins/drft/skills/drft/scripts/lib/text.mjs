// Text helpers for the deterministic checks. No AI, no network, no dependencies.

const NUMBER_WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000, million: 1e6, billion: 1e9,
  dozen: 12, twice: 2, double: 2, doubled: 2, doubles: 2, doubling: 2, twofold: 2,
  triple: 3, tripled: 3, triples: 3, tripling: 3, threefold: 3,
  quadruple: 4, quadrupled: 4, quadrupling: 4, fourfold: 4,
  half: 0.5, halved: 0.5, halves: 0.5, halving: 0.5,
};

export const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

export function wordList(s) {
  return (String(s).toLowerCase().match(/[a-z0-9][a-z0-9+#'’-]*/g) ?? []).map((w) => w.replace(/['’-]+$/, ''));
}

export const wordCount = (s) => wordList(s).length;

function normNumber(raw) {
  let t = /^\d{1,3}(,\d{3})+$/.test(raw) ? raw.replace(/,/g, '') : raw.replace(',', '.');
  if (t.includes('.')) t = String(parseFloat(t));
  return t;
}

const UNITS = { '%': '%', percent: '%', k: 'k', thousand: 'k', m: 'm', mm: 'm', million: 'm', b: 'b', bn: 'b', billion: 'b', x: 'x' };

// Every number a line states, with its unit, so "40%" never matches "40 pipelines".
// "six teams" and "6 teams" both give "6"; "400M" and "400 million" both give "400m";
// "$2.4M" gives "$2.4m".
export function numbers(s) {
  const text = String(s);
  const out = new Set();
  const re = /([$£€])?\s?(\d+(?:[.,]\d+)*)\s?(%|percent\b|k\b|thousand\b|mm\b|m\b|million\b|bn\b|b\b|billion\b|x\b)?/gi;
  for (const m of text.matchAll(re)) {
    const unit = m[3] ? UNITS[m[3].toLowerCase()] : '';
    out.add(`${m[1] ? '$' : ''}${normNumber(m[2])}${unit}`);
  }
  const words = wordList(text);
  words.forEach((w, i) => {
    if (NUMBER_WORDS[w] == null) return;
    const unit = UNITS[words[i + 1]] ?? '';
    out.add(`${NUMBER_WORDS[w]}${unit}`);
  });
  return out;
}

const NOT_TERMS = new Set(['i', 'a', 'an', 'the', 'and', 'or', 'of', 'for', 'to', 'in', 'on', 'at', 'by', 'with', 'from', 'as', 'is', 'was', 'were', 'be', 'it', 'its', 'our', 'we']);

// Named things: tools, companies, products, acronyms. "AWS", "Kafka" mid-sentence,
// "Node.js", "C++", "GraphQL". Sentence-initial capitals are ordinary words.
export function terms(s) {
  const text = String(s);
  const out = new Map();
  const tokens = [...text.matchAll(/[A-Za-z][A-Za-z0-9]*(?:[+#]+|(?:[./][A-Za-z0-9]+)+)?/g)];
  tokens.forEach((m, i) => {
    const t = m[0];
    const lower = t.toLowerCase();
    if (/\d/.test(text[m.index - 1] ?? '')) return; // the "M" in "400M" is a unit, not a name
    if (NOT_TERMS.has(lower)) return;
    const raw = text.slice(0, m.index);
    const before = raw.trimEnd();
    // A new line, or Markdown's "#", "-" or "*" in front of it, starts a sentence too.
    const sentenceStart = i === 0 || before === '' || /[.!?:;•–—(]$/.test(before) || /(^|\n)[ \t]*(?:[#*-]+[ \t]*)?$/.test(raw);
    const isTerm =
      /[A-Z].*[A-Z]/.test(t) || // AWS, GraphQL
      /[a-z][A-Z]/.test(t) || // iOS, eBay
      /[+#./]/.test(t.slice(1)) || // C++, C#, Node.js
      (/^[A-Z]/.test(t) && !sentenceStart);
    if (isTerm && !out.has(lower)) out.set(lower, t);
  });
  return out;
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function hasTerm(text, term) {
  return new RegExp(`(^|[^A-Za-z0-9])${escape(term)}($|[^A-Za-z0-9+#])`, 'i').test(String(text));
}

export function hasPhrase(text, phrase) {
  return new RegExp(`(^|[^a-z0-9])${escape(phrase.toLowerCase())}($|[^a-z0-9])`).test(String(text).toLowerCase());
}

export function countPhrase(text, phrase) {
  return (String(text).toLowerCase().match(new RegExp(`(^|[^a-z0-9])${escape(phrase.toLowerCase())}(?=$|[^a-z0-9])`, 'g')) ?? []).length;
}

export const firstWord = (s) => wordList(s)[0] ?? '';

const IRREGULAR_PAST = new Set([
  'built', 'led', 'ran', 'wrote', 'made', 'grew', 'cut', 'drove', 'won', 'set', 'took', 'began', 'brought',
  'taught', 'sold', 'held', 'kept', 'found', 'gave', 'met', 'rebuilt', 'rewrote', 'spent', 'sent', 'shot',
  'split', 'spun', 'stood', 'struck', 'swept', 'threw', 'understood', 'upheld', 'withdrew', 'oversaw', 'chose',
  'drew', 'fed', 'fought', 'got', 'hid', 'hit', 'laid', 'lent', 'let', 'lost', 'paid', 'put', 'quit', 'read',
  'rode', 'rose', 'saw', 'sought', 'shut', 'slid', 'spoke', 'stole', 'stuck', 'thought', 'told', 'went', 'woke',
]);

export const isPast = (w) => /ed$/.test(w) || IRREGULAR_PAST.has(w);

// "I/O" and "CI/CD" are not first person.
export const FIRST_PERSON = /(^|[^A-Za-z/])(I|[Mm]y|[Mm]e|[Mm]yself|[Mm]ine)(?=$|[^A-Za-z/])/;

// Tools and platforms people often write in lowercase or at the start of a
// sentence, where capitalisation can't tell a name from an ordinary word.
export const TOOLS = [
  'python', 'java', 'javascript', 'typescript', 'golang', 'rust', 'ruby', 'scala', 'kotlin', 'swift', 'php', 'perl', 'haskell', 'elixir', 'clojure', 'matlab', 'julia',
  'sql', 'nosql', 'postgres', 'postgresql', 'mysql', 'sqlite', 'mongodb', 'redis', 'cassandra', 'dynamodb', 'elasticsearch', 'opensearch', 'snowflake', 'bigquery', 'redshift', 'databricks', 'clickhouse', 'neo4j', 'oracle',
  'spark', 'pyspark', 'hadoop', 'hive', 'kafka', 'flink', 'beam', 'airflow', 'dagster', 'prefect', 'dbt', 'fivetran', 'looker', 'tableau', 'metabase', 'superset', 'excel', 'powerbi',
  'pandas', 'numpy', 'scipy', 'polars', 'pytorch', 'tensorflow', 'keras', 'jax', 'sklearn', 'scikit-learn', 'xgboost', 'lightgbm', 'huggingface', 'langchain', 'llamaindex', 'mlflow', 'kubeflow', 'sagemaker', 'vertex',
  'react', 'nextjs', 'next.js', 'vue', 'nuxt', 'angular', 'svelte', 'redux', 'tailwind', 'webpack', 'vite', 'node', 'node.js', 'nodejs', 'express', 'nestjs', 'django', 'flask', 'fastapi', 'rails', 'laravel', 'spring', 'graphql', 'grpc', 'rest',
  'docker', 'kubernetes', 'k8s', 'helm', 'terraform', 'pulumi', 'ansible', 'chef', 'puppet', 'jenkins', 'circleci', 'argocd', 'istio', 'envoy', 'nginx', 'linux', 'bash',
  'aws', 'gcp', 'azure', 'lambda', 'ec2', 's3', 'cloudflare', 'vercel', 'heroku', 'firebase', 'supabase',
  'datadog', 'grafana', 'prometheus', 'splunk', 'sentry', 'newrelic', 'pagerduty', 'opentelemetry',
  'git', 'github', 'gitlab', 'bitbucket', 'jira', 'confluence', 'figma', 'sketch', 'notion', 'salesforce', 'hubspot', 'marketo', 'zendesk', 'segment', 'amplitude', 'mixpanel', 'stripe', 'shopify', 'sap', 'workday', 'netsuite',
  'ios', 'android', 'flutter', 'xamarin', 'unity', 'unreal',
  'hipaa', 'gdpr', 'soc2', 'pci', 'iso27001', 'scrum', 'kanban', 'safe', 'pmp', 'cpa', 'cfa',
];

// Verbs that claim a result. An edit can't add one the line didn't state.
export const OUTCOME = /^(increas|improv|reduc|boost|grow|grew|grown|lower|accelerat|decreas|eliminat|shorten|expand|outperform|exceed|maximi[sz]|minimi[sz]|sav(e|ed|es|ing)$|cut$|cuts$|cutting$|doubl|tripl|halv|sped$)/;
export const outcomeWords = (s) => new Set(wordList(s).filter((w) => OUTCOME.test(w)).map((w) => w.slice(0, 5)));
