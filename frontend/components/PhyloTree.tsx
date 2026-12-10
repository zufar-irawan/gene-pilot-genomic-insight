'use client';
import { useEffect, useMemo, useRef } from 'react';
import * as d3 from 'd3';
import { parseNewick, type TNode } from '@/lib/newick';

const MARGIN = { top: 34, right: 280, bottom: 34, left: 56 };
const ROW = 38;
const MIN_WIDTH = 640;
const MIN_HEIGHT = 340;

const normalize = (value: string) => value.toLowerCase().replace(/[_\s]+/g, ' ');
const isSupport = (node: TNode) => node.label !== '' && !Number.isNaN(Number(node.label));

export default function PhyloTree({
    newick,
    queryLabel,
    fileName,
}: {
    newick: string;
    queryLabel?: string;
    fileName: string;
}) {
    const hostRef = useRef<HTMLDivElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

    const parsed = useMemo<{ data: TNode | null; error: string }>(() => {
        try {
            return { data: parseNewick(newick.trim()), error: '' };
        } catch {
            return { data: null, error: 'Format Newick tidak dapat dibaca.' };
        }
    }, [newick]);

    useEffect(() => {
        const host = hostRef.current;
        const svgElement = svgRef.current;
        const treeData = parsed.data;
        if (!host || !svgElement || !treeData) return;

        const root = d3.hierarchy<TNode>(treeData, (node) => node.children);
        const layout = d3.tree<TNode>().nodeSize([ROW, ROW]);
        const pointRoot = layout(root);

        // Panjang cabang kumulatif dipakai untuk posisi horizontal (phylogram).
        // Bila Newick tidak punya branch length, gunakan kedalaman node.
        const hasLength = pointRoot.descendants().some((node) => node.data.len !== null);
        const cumulative = new Map<TNode, number>();
        pointRoot.each((node) => {
            const parentTotal = node.parent ? cumulative.get(node.parent.data) ?? 0 : 0;
            const edge = node.parent ? node.data.len ?? (hasLength ? 0 : 1) : 0;
            cumulative.set(node.data, parentTotal + edge);
        });

        const leaves = pointRoot.leaves();
        const xs = pointRoot.descendants().map((node) => node.x);
        const minX = d3.min(xs) ?? 0;
        const maxX = d3.max(xs) ?? 0;
        const width = Math.max(MIN_WIDTH, host.clientWidth || 860);
        const height = Math.max(
            MIN_HEIGHT,
            maxX - minX + MARGIN.top + MARGIN.bottom + ROW,
        );
        const maxLength = d3.max([...cumulative.values()]) ?? 1;
        const xScale = d3
            .scaleLinear()
            .domain([0, maxLength || 1])
            .range([MARGIN.left, width - MARGIN.right]);
        const yOffset = MARGIN.top - minX + ROW / 2;
        const yOf = (node: d3.HierarchyPointNode<TNode>) => node.x + yOffset;
        const target = queryLabel ? normalize(queryLabel) : '';
        const isQuery = (node: d3.HierarchyPointNode<TNode>) =>
            !!target && normalize(node.data.label).includes(target);

        const svg = d3.select(svgElement);
        svg.selectAll('*').remove();
        svg
            .attr('viewBox', `0 0 ${width} ${height}`)
            .attr('width', '100%')
            .attr('height', height)
            .attr('role', 'img')
            .attr('aria-label', 'Pohon filogenetik');

        const zoomLayer = svg.append('g');

        const zoom = d3
            .zoom<SVGSVGElement, unknown>()
            .scaleExtent([0.25, 8])
            .on('zoom', (event) => {
                zoomLayer.attr('transform', event.transform.toString());
            });
        zoomRef.current = zoom;
        svg.call(zoom).on('dblclick.zoom', null);

        // Sorot daun query di belakang garis pohon.
        if (target) {
            zoomLayer
                .append('g')
                .selectAll('rect')
                .data(leaves.filter(isQuery))
                .join('rect')
                .attr('x', MARGIN.left - 24)
                .attr('y', (node) => yOf(node) - ROW / 2)
                .attr('width', width - MARGIN.left - 8)
                .attr('height', ROW)
                .attr('rx', 7)
                .attr('fill', '#c9f2e5');
        }

        // Garis cabang siku (cladogram) dengan panjang cabang sebenarnya.
        zoomLayer
            .append('g')
            .attr('fill', 'none')
            .attr('stroke', '#6b7280')
            .attr('stroke-width', 1.8)
            .selectAll('path')
            .data(pointRoot.links())
            .join('path')
            .attr('d', (link) => {
                const sx = xScale(cumulative.get(link.source.data) ?? 0);
                const sy = yOf(link.source);
                const tx = xScale(cumulative.get(link.target.data) ?? 0);
                const ty = yOf(link.target);
                return `M${sx},${sy}H${tx}V${ty}`;
            });

        const nodes = zoomLayer
            .append('g')
            .selectAll('g')
            .data(pointRoot.descendants())
            .join('g')
            .attr(
                'transform',
                (node) =>
                    `translate(${xScale(cumulative.get(node.data) ?? 0)},${yOf(node)})`,
            );

        nodes
            .filter((node) => !!node.children)
            .append('circle')
            .attr('r', 4)
            .attr('fill', '#0f5f4a');

        const leafNodes = nodes.filter((node) => !node.children);
        leafNodes
            .append('circle')
            .attr('r', (node) => (isQuery(node) ? 6 : 5))
            .attr('fill', (node) => (isQuery(node) ? '#0f5f4a' : '#6b7280'));

        leafNodes
            .append('text')
            .attr('x', 12)
            .attr('dy', '0.32em')
            .style('font-size', '13px')
            .style('fill', '#0b1b33')
            .style('font-weight', (node) => (isQuery(node) ? 700 : 400))
            .text((node) => {
                const label = node.data.label.replace(/_/g, ' ');
                const short = label.length > 38 ? `${label.slice(0, 37)}…` : label;
                return `${short}${isQuery(node) ? ' — Query Target' : ''}`;
            });

        nodes
            .filter((node) => !!node.children && node !== pointRoot && isSupport(node.data))
            .append('text')
            .attr('x', 6)
            .attr('y', -8)
            .style('font-size', '10px')
            .style('fill', '#0f5f4a')
            .style('font-weight', 600)
            .text((node) => node.data.label);

        nodes.append('title').text((node) => {
            const parts: string[] = [];
            if (node.data.label) parts.push(node.data.label.replace(/_/g, ' '));
            else if (node.children) parts.push('Internal node');
            if (node.children && isSupport(node.data)) parts.push(`Support: ${node.data.label}`);
            if (node.data.len !== null) parts.push(`Branch length: ${node.data.len}`);
            parts.push(`Root-to-tip distance: ${(cumulative.get(node.data) ?? 0).toFixed(5)}`);
            if (isQuery(node)) parts.push('Query target');
            return parts.join('\n');
        });

        zoomLayer
            .append('text')
            .attr('x', 4)
            .attr('y', yOf(pointRoot) - 10)
            .attr('font-size', 11)
            .attr('fill', '#51607a')
            .text('Root');
    }, [parsed, queryLabel]);

    const zoomBy = (factor: number) => {
        const svg = svgRef.current;
        const zoom = zoomRef.current;
        if (!svg || !zoom) return;
        d3.select(svg).transition().duration(180).call(zoom.scaleBy, factor);
    };

    const resetZoom = () => {
        const svg = svgRef.current;
        const zoom = zoomRef.current;
        if (!svg || !zoom) return;
        d3.select(svg)
            .transition()
            .duration(180)
            .call(zoom.transform, d3.zoomIdentity);
    };

    const exportSvg = () => {
        const source = svgRef.current;
        if (!source) return;

        const clone = source.cloneNode(true) as SVGSVGElement;
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.querySelector('g')?.removeAttribute('transform');

        const blob = new Blob([new XMLSerializer().serializeToString(clone)], {
            type: 'image/svg+xml;charset=utf-8',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${fileName.replace(/\.\w+$/, '') || 'tree'}_tree.svg`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    return (
        <>
            <div className="tbar">
                <button onClick={() => zoomBy(1.25)} aria-label="Zoom in">+</button>
                <button onClick={() => zoomBy(0.8)} aria-label="Zoom out">−</button>
                <button onClick={resetZoom}>Reset</button>
                <button onClick={exportSvg}>Export SVG</button>
            </div>
            <p className="sub">
                Pohon filogenetik IQ-TREE (Newick) dirender dengan D3.js.
                Seret untuk menggeser, scroll untuk zoom, arahkan kursor ke node untuk detail.
            </p>
            <div className="tree" ref={hostRef}>
                {parsed.error ? (
                    <div className="empty">{parsed.error}</div>
                ) : (
                    <svg ref={svgRef} />
                )}
            </div>
        </>
    );
}
