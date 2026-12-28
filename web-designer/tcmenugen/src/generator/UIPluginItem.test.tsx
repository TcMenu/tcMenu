import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {fireEvent, render, screen} from '@testing-library/react';
import UIPluginItem from './UIPluginItem';
import {
    FontMode,
    PropertyDescription,
    PropertyValidationMode,
    PropValidationInfo,
    PublishableCodePluginItem,
    ThemeDescription,
    ThemeMode
} from './TcCodeGeneration';
import {SubSystem} from '../domain/ProjectStruct';
import {AnalogMenuItem, BooleanMenuItem} from '../domain/MenuItem';
import {useCurrentlyOpenProject} from '../App';

vi.mock('../App', () => ({
    useCurrentlyOpenProject: vi.fn(),
}));

describe('UIPluginItem MENUITEM property', () => {
    const boolItem = new BooleanMenuItem('2');
    boolItem.setItemName('Connected');
    const analogItem = new AnalogMenuItem('3');
    analogItem.setItemName('Volume');

    beforeEach(() => {
        vi.mocked(useCurrentlyOpenProject).mockReturnValue({
            menuTree: {
                getAllItems: () => [boolItem, analogItem],
            },
            options: {projectIoExpanders: []},
        } as any);
    });

    const makePlugin = (latestValue: string) => new PublishableCodePluginItem(
        'Core remote control',
        'Apache 2.0',
        'The Coders Corner',
        'simhub-connector',
        'Simhub serial connector',
        'Use this option to update menu items from simhub.',
        ['ARDUINO_AVR'],
        SubSystem.REMOTE,
        '',
        'https://example.com',
        new ThemeDescription(ThemeMode.NONE, FontMode.DEFAULT_FONT),
        [{name: 'STATUS_MENUITEM', subsystem: SubSystem.REMOTE, latestValue}],
        {
            STATUS_MENUITEM: new PropertyDescription(
                'Connection Status menu item (-1 none)',
                new PropValidationInfo(PropertyValidationMode.MENUITEM, 0, 0, [], 'boolean'),
                'Optional BooleanMenuItem that shows connection status'
            ),
        }
    );

    it('renders a menu item select filtered to BooleanMenuItem with -1 selected for No Item', () => {
        const onPropertyChange = vi.fn();
        render(
            <UIPluginItem
                subsystem={SubSystem.REMOTE}
                boardId="ARDUINO_AVR"
                plugin={makePlugin('-1')}
                onPropertyChange={onPropertyChange}
                onSelectPlugin={vi.fn()}
            />
        );

        const select = screen.getByLabelText('Connection Status menu item (-1 none)') as HTMLSelectElement;
        expect(select.tagName).toBe('SELECT');
        expect(select.value).toBe('-1');
        expect(select.className).not.toContain('invalid-input');

        const options = Array.from(select.options).map(o => o.text);
        expect(options).toEqual(['No Item', 'Connected [2]']);

        fireEvent.change(select, {target: {value: '2'}});
        expect(onPropertyChange).toHaveBeenCalledWith('STATUS_MENUITEM', '2');
    });

    it('marks unknown non-default menu item id as invalid-input', () => {
        render(
            <UIPluginItem
                subsystem={SubSystem.REMOTE}
                boardId="ARDUINO_AVR"
                plugin={makePlugin('99')}
                onPropertyChange={vi.fn()}
                onSelectPlugin={vi.fn()}
            />
        );

        const select = screen.getByLabelText('Connection Status menu item (-1 none)') as HTMLSelectElement;
        expect(select.className).toContain('invalid-input');
    });
});
