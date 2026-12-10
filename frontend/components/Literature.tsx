'use client';
import { useState } from 'react';
import type { LiteratureResult } from '@/lib/types';

export default function Literature({ data }: { data: LiteratureResult }) {
    const [query, setQuery] = useState('');
    const term = query.toLowerCase();
    const items = data.articles.filter((article) =>
        !term ||
        [article.title, article.journal, article.year]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(term),
    );

    return (
        <>
            <span className="chip" style={{ float: 'right' }}>{data.articles.length} Found</span>
            <input
                className="lf"
                placeholder="Filter articles by term…"
                aria-label="Filter literatur"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
            />
            {!data.articles.length && (
                <div className="empty" style={{ marginTop: 12 }}>
                    Backend tidak mengembalikan literatur untuk deskripsi ini.
                </div>
            )}
            {!!data.articles.length && !items.length && (
                <div className="empty" style={{ marginTop: 12 }}>
                    Tidak ada artikel yang cocok dengan filter.
                </div>
            )}
            {items.map((article) => (
                <article className="lit" key={article.pmid}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span className="mono">{article.journal}</span>
                        <b className="mono">{article.year}</b>
                    </div>
                    <h4>{article.title}</h4>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="mono">PMID: {article.pmid}</span>
                        {/^\d+$/.test(article.pmid) && (
                            <a
                                href={`https://pubmed.ncbi.nlm.nih.gov/${article.pmid}/`}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                Read Paper ↗
                            </a>
                        )}
                    </div>
                </article>
            ))}
        </>
    );
}
