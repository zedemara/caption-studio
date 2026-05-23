import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PresetPicker } from '../components/PresetPicker';
import { PRESETS } from '../presets';

const noop = vi.fn();

describe('PresetPicker', () => {
  it('renders all preset names', () => {
    render(<PresetPicker presets={PRESETS} activeId={null} onSelect={noop} onCreateStyle={noop} onDelete={noop} />);
    for (const p of PRESETS) {
      expect(screen.getByText(p.name)).toBeInTheDocument();
    }
  });

  it('shows CUSTOM · Save as… badge when no preset is active', () => {
    render(<PresetPicker presets={PRESETS} activeId={null} onSelect={noop} onCreateStyle={noop} onDelete={noop} />);
    expect(screen.getByText(/CUSTOM/)).toBeInTheDocument();
  });

  it('hides CUSTOM badge when a preset is active', () => {
    render(<PresetPicker presets={PRESETS} activeId="zt-talk-expand" onSelect={noop} onCreateStyle={noop} onDelete={noop} />);
    expect(screen.queryByText(/CUSTOM/)).toBeNull();
  });

  it('shows ON badge only on the active preset', () => {
    render(<PresetPicker presets={PRESETS} activeId="zt-talk-expand" onSelect={noop} onCreateStyle={noop} onDelete={noop} />);
    const badges = screen.getAllByText('ON');
    expect(badges).toHaveLength(1);
  });

  it('calls onSelect with the clicked preset', () => {
    const onSelect = vi.fn();
    render(<PresetPicker presets={PRESETS} activeId={null} onSelect={onSelect} onCreateStyle={noop} onDelete={noop} />);
    fireEvent.click(screen.getByText('ZT Main'));
    expect(onSelect).toHaveBeenCalledWith(PRESETS[0]);
  });

  it('calls onCreateStyle when CUSTOM Save as… is clicked', () => {
    const onCreateStyle = vi.fn();
    render(<PresetPicker presets={PRESETS} activeId={null} onSelect={noop} onCreateStyle={onCreateStyle} onDelete={noop} />);
    fireEvent.click(screen.getByText(/CUSTOM/));
    expect(onCreateStyle).toHaveBeenCalledTimes(1);
  });

  it('calls onCreateStyle when + Create is clicked', () => {
    const onCreateStyle = vi.fn();
    render(<PresetPicker presets={PRESETS} activeId="zt-talk-expand" onSelect={noop} onCreateStyle={onCreateStyle} onDelete={noop} />);
    fireEvent.click(screen.getByText('+ Create'));
    expect(onCreateStyle).toHaveBeenCalledTimes(1);
  });

  it('shows delete button only for non-builtin presets', () => {
    const custom = [...PRESETS, { id: 'my-style', name: 'My Style', params: PRESETS[0].params }];
    render(<PresetPicker presets={custom} activeId={null} onSelect={noop} onCreateStyle={noop} onDelete={noop} />);
    const deleteButtons = screen.getAllByTitle('Delete style');
    expect(deleteButtons).toHaveLength(1);
  });

  it('calls onDelete with the correct id', () => {
    const onDelete = vi.fn();
    const custom = [...PRESETS, { id: 'my-style', name: 'My Style', params: PRESETS[0].params }];
    render(<PresetPicker presets={custom} activeId={null} onSelect={noop} onCreateStyle={noop} onDelete={onDelete} />);
    fireEvent.click(screen.getByTitle('Delete style'));
    expect(onDelete).toHaveBeenCalledWith('my-style');
  });
});
