import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TranscriptEditor } from '../components/TranscriptEditor';
import type { Word } from '../types';

const WORDS: Word[] = [
  { word: 'Hello', start: 0.0, end: 0.5 },
  { word: 'world', start: 0.6, end: 1.1 },
];

describe('TranscriptEditor', () => {
  it('renders block text with all words', () => {
    render(<TranscriptEditor words={WORDS} onChange={vi.fn()} currentTime={0} />);
    expect(screen.getByText('Hello world')).toBeInTheDocument();
  });

  it('shows the hint text', () => {
    render(<TranscriptEditor words={WORDS} onChange={vi.fn()} currentTime={0} />);
    expect(screen.getByText(/Click any block to edit/)).toBeInTheDocument();
  });

  it('clicking a block opens a textarea with the block text', () => {
    render(<TranscriptEditor words={WORDS} onChange={vi.fn()} currentTime={0} />);
    fireEvent.click(screen.getByText('Hello world'));
    expect(screen.getByRole('textbox')).toHaveValue('Hello world');
  });

  it('editing and saving calls onChange with updated words', () => {
    const onChange = vi.fn();
    render(<TranscriptEditor words={WORDS} onChange={onChange} currentTime={0} />);
    fireEvent.click(screen.getByText('Hello world'));

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Hi there' } });
    fireEvent.click(screen.getByText('Save ↵'));

    expect(onChange).toHaveBeenCalledTimes(1);
    const updated: Word[] = onChange.mock.calls[0][0];
    expect(updated.map(w => w.word)).toEqual(['Hi', 'there']);
  });

  it('pressing Escape cancels editing without calling onChange', () => {
    const onChange = vi.fn();
    render(<TranscriptEditor words={WORDS} onChange={onChange} currentTime={0} />);
    fireEvent.click(screen.getByText('Hello world'));

    const textarea = screen.getByRole('textbox');
    fireEvent.keyDown(textarea, { key: 'Escape' });

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Hello world')).toBeInTheDocument();
  });

  it('pressing Enter saves the block', () => {
    const onChange = vi.fn();
    render(<TranscriptEditor words={WORDS} onChange={onChange} currentTime={0} />);
    fireEvent.click(screen.getByText('Hello world'));

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Hey world' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('redistributes timing evenly across edited words', () => {
    const onChange = vi.fn();
    render(<TranscriptEditor words={WORDS} onChange={onChange} currentTime={0} />);
    fireEvent.click(screen.getByText('Hello world'));

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'A B C' } });
    fireEvent.click(screen.getByText('Save ↵'));

    const updated: Word[] = onChange.mock.calls[0][0];
    expect(updated).toHaveLength(3);
    expect(updated[0].start).toBeCloseTo(0.0);
    expect(updated[2].end).toBeCloseTo(1.1);
  });
});
