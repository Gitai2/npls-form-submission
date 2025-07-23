import * as React from 'react';
import * as ReactDom from 'react-dom';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';

import Nplsform from './components/Nplsform';

export interface INplsformWebPartProps {}

export default class NplsformWebPart extends BaseClientSideWebPart<INplsformWebPartProps> {
  public render(): void {
    const element: React.ReactElement = React.createElement(Nplsform, {});
    ReactDom.render(element, this.domElement);
  }
}
