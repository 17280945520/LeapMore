import { Want } from '@kit.AbilityKit';
import { FormExtensionAbility, formInfo, formBindingData } from '@kit.FormKit';
import { refreshWidget, widgetData, widgetPrefs } from '../plugins/LeapNative';
import { handleWidgetTap } from './WidgetDirect';

export default class WidgetAbility extends FormExtensionAbility {
  onAddForm(want: Want): formBindingData.FormBindingData {
    const id = want.parameters?.[formInfo.FormParam.IDENTITY_KEY] as string;
    const dimension = want.parameters?.[formInfo.FormParam.DIMENSION_KEY] as number ?? 2;
    const prefs = widgetPrefs(this.context);
    if (id) {
      prefs.putSync('widget-' + id, dimension);
      prefs.flush().catch(() => {});
      if (dimension === 4 && prefs.getSync('map-cache', '')) {
        setTimeout(() => { this.onUpdateForm(id); }, 100);
      }
    }
    return widgetData(prefs, dimension, this.context.config.colorMode, this.context.config.fontSizeScale);
  }
  onUpdateForm(formId: string): void {
    const prefs = widgetPrefs(this.context);
    refreshWidget(this.context, prefs, formId).catch(() => {});
  }
  async onFormEvent(formId: string, message: string): Promise<void> {
    await handleWidgetTap(this.context, formId, message);
  }
  onRemoveForm(formId: string): void {
    const prefs = widgetPrefs(this.context);
    prefs.deleteSync('widget-' + formId);
    prefs.flush().catch(() => {});
  }
}
