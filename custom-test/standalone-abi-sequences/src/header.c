#include "jayess.h"

void verify_sequences(struct JayessArgument_9_copy_rows_0 rows) {
    struct JayessStatus_copy_rows result = copy_rows(rows);
    if (result.ok && result.value.length && result.value.data[0].present) {
        const struct JayessNested_9_copy_rows_item_value *row = &result.value.data[0].value;
        size_t count = row->item_1.length;
        (void)count;
    }
    jayess_free_status_copy_rows(result);
}
